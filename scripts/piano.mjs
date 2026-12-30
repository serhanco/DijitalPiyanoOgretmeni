// Faz 13 checks in a real browser: a fake Clavinova behind Web MIDI (an input and an
// output that records what the app sends), the keyboard setup wizard, example notes
// played on the piano, the sustain pedal holding notes, the screen wake lock, the app
// manifest and icons, and the app opening offline from the service worker.
// Usage: npm run build && npx vite preview --port 4173 & npm run piano [-- <screenshot dir>]

import { mkdirSync } from 'node:fs'
import { chromium } from 'playwright'

const out = process.argv[2] ?? 'piano-screens'
const url = process.env.APP_URL ?? 'http://localhost:4173/'
mkdirSync(out, { recursive: true })

const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {})
const context = await browser.newContext({ viewport: { width: 390, height: 844 } })
await context.addInitScript(() => {
  localStorage.setItem('dpo-welcomed', '1')
  if (localStorage.getItem('dpo-intro') === null) localStorage.setItem('dpo-intro', 'off')
  if (localStorage.getItem('dpo-intros') === null) localStorage.setItem('dpo-intros', 'off')
  // Test mode opens every lesson.
  if (!localStorage.getItem('dpo-settings'))
    localStorage.setItem('dpo-settings', JSON.stringify({ state: { testMode: true }, version: 0 }))
  const input = {
    id: 'clp-in',
    name: 'Digital Piano',
    manufacturer: 'Yamaha Corporation',
    state: 'connected',
    onmidimessage: null,
  }
  window.__sent = []
  const output = {
    id: 'clp-out',
    name: 'Digital Piano',
    manufacturer: 'Yamaha Corporation',
    state: 'connected',
    send: (data, at) => window.__sent.push({ data: [...data], at: at ?? performance.now() }),
  }
  const access = { inputs: new Map([['clp-in', input]]), outputs: new Map([['clp-out', output]]), onstatechange: null }
  Object.defineProperty(navigator, 'requestMIDIAccess', { value: async () => access })
  window.__fakeMidi = (bytes) => input.onmidimessage?.({ data: new Uint8Array(bytes), timeStamp: performance.now() })
  // Count wake lock requests (headless Chromium may refuse the real one).
  window.__wakeLocks = 0
  Object.defineProperty(navigator, 'wakeLock', {
    value: {
      request: async () => {
        window.__wakeLocks++
        return { release: async () => undefined }
      },
    },
  })
})
const page = await context.newPage()
page.setDefaultTimeout(10000)
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
page.on(
  'console',
  (m) =>
    m.type() === 'error' && !/ERR_FAILED|ERR_TUNNEL|ERR_INTERNET_DISCONNECTED/.test(m.text()) && errors.push(m.text()),
)
const midi = (bytes) => page.evaluate((b) => window.__fakeMidi(b), bytes)
const check = (ok, message) => ok || errors.push(message)

await page.goto(url)
await page.waitForSelector('.home')

// The manifest lists PNG icons that exist.
const manifest = await page.evaluate(async () => {
  const href = document.querySelector('link[rel="manifest"]')?.getAttribute('href')
  return href ? (await fetch(href)).json() : null
})
check(manifest, 'No web app manifest linked')
for (const icon of manifest?.icons ?? []) {
  const status = await page.evaluate(async (src) => (await fetch(src)).status, icon.src)
  check(status === 200, `Icon ${icon.src}: HTTP ${status}`)
}
check(
  manifest?.icons?.some((i) => i.purpose === 'maskable'),
  'No maskable icon',
)

// The wizard, from the settings sheet.
await page.getByLabel('Ayarlar').click()
await page.locator('.settings [data-open-setup]').click()
await page.waitForSelector('.setup[data-setup-step="connect"]')
await page.click('[data-setup-connect]')
await page.waitForSelector('[data-setup-devices]')
check((await page.textContent('[data-setup-devices]')).includes('Clavinova'), 'Wizard: the Clavinova is not recognised')
await page.screenshot({ path: `${out}/setup-connect.png` })
await page.click('[data-setup-next]')

// Keys: leftmost and rightmost of 88.
await midi([0x90, 21, 80])
await midi([0x80, 21, 0])
await midi([0x90, 108, 80])
await midi([0x80, 108, 0])
await page.waitForSelector('[data-setup-range]')
check((await page.textContent('[data-setup-range]')).includes('88 tuş, hepsi geliyor'), 'Wizard: 88 keys not seen')
await page.screenshot({ path: `${out}/setup-keys.png` })
await page.click('[data-setup-next]')

// Do-Mi-Sol together.
await midi([0x90, 60, 90])
await midi([0x90, 64, 90])
await midi([0x90, 67, 90])
await page.waitForSelector('[data-setup-chord]')
for (const n of [60, 64, 67]) await midi([0x80, n, 0])
await page.click('[data-setup-next]')

// Touch: soft, then loud.
await midi([0x90, 62, 20])
await midi([0x80, 62, 0])
await midi([0x90, 62, 120])
await midi([0x80, 62, 0])
await page.waitForSelector('[data-setup-touch]')
check((await page.textContent('[data-setup-touch]')).includes('çalışıyor'), 'Wizard: touch not recognised')
await page.screenshot({ path: `${out}/setup-touch.png` })
await page.click('[data-setup-next]')

// Pedal.
await midi([0xb0, 64, 127])
await midi([0xb0, 64, 0])
await page.waitForSelector('[data-setup-pedal]')
await page.click('[data-setup-next]')

// Sound: Do-Mi-Sol goes out to the piano.
await page.evaluate(() => (window.__sent.length = 0))
await page.click('[data-setup-play]')
await page.waitForTimeout(1400)
const sentOn = await page.evaluate(() => window.__sent.filter((m) => m.data[0] === 0x90).map((m) => m.data[1]))
check(sentOn.join() === '60,64,67', `Wizard: notes sent to the piano: ${sentOn.join()}`)
await page.getByText('Duydum', { exact: true }).click()
await page.click('[data-setup-next]')
await page.waitForSelector('[data-setup-latency]')
await page.click('[data-setup-next]')

// The report.
const report = await page.textContent('[data-setup-report]')
for (const want of [
  'Digital Piano (Yamaha Corporation)',
  'La0 – Do8 (88 tuş',
  'Sustain pedalı: evet',
  'piyanodan duyuldu: evet',
])
  check(report.includes(want), `Report lacks "${want}": ${report}`)
await page.screenshot({ path: `${out}/setup-report.png`, fullPage: true })
await page.click('[data-setup-done]')
await page.waitForSelector('.home')

/** Wait until the map stops gliding to the lesson just played: a forced click on a moving node misses it. */
async function settle() {
  await page.waitForSelector('.home')
  await page.waitForTimeout(300)
  for (let last = -1, still = 0, i = 0; i < 50 && still < 3; i++) {
    const y = await page.evaluate(() => window.scrollY)
    still = y === last ? still + 1 : 0
    last = y
    await page.waitForTimeout(100)
  }
}

/** Play the lesson with taps of `tapMs`, holding the sustain pedal down from start to end when `pedal`. */
async function playYanki(pedal) {
  await settle()
  await page.getByRole('button', { name: 'Yankı: Dörtlükler', exact: true }).click({ force: true })
  await page.locator('.lesson-peek-go').click()
  await page.waitForSelector('.beat-start')
  await page.evaluate(() => (window.__sent.length = 0))
  await page.click('.beat-start')
  await page.waitForFunction(() => window.__dpoBeat)
  const lengthMs = await page.evaluate((usePedal) => {
    const t = window.__dpoBeat
    const fake = window.__fakeMidi
    if (usePedal) fake([0xb0, 64, 127])
    for (const r of t.records) {
      if (r.rest || r.demo) continue
      window.setTimeout(() => {
        const el = document.querySelector(`.key[data-midi="${r.target}"]`)
        el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 5, isPrimary: true }))
        window.setTimeout(() => el.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 5 })), 60)
      }, r.dueAt - performance.now())
    }
    const last = t.records.at(-1)
    if (usePedal) window.setTimeout(() => fake([0xb0, 64, 0]), last.dueAt + t.beatMs * 0.98 - performance.now())
    return t.endAt - performance.now()
  }, pedal)
  check((await page.evaluate(() => window.__wakeLocks)) > 0, 'No screen wake lock during the lesson')
  await page.waitForSelector('.results', { timeout: lengthMs + 10000 })
  await page.waitForTimeout(600)
  // A level-up or new badge may cover the results.
  if (await page.locator('.overlay .btn').count()) await page.locator('.overlay .btn').first().click()
  const card = await page.textContent('.results')
  const demo = await page.evaluate(() => window.__sent.filter((m) => m.data[0] === 0x90).length)
  return { card, demo }
}

// Yankı without the pedal: short taps are short.
const plain = await playYanki(false)
check(plain.demo >= 4, `Yankı: the app's notes did not go to the piano (${plain.demo} sent)`)
check(/erken bıraktın/.test(plain.card), 'Yankı without pedal: short taps were not called short')
await page.screenshot({ path: `${out}/results-no-pedal.png`, fullPage: true })
await page.getByText('Derslere dön').click()
await page.waitForSelector('.home')
// …and with the pedal down they are held.
const held = await playYanki(true)
check(!/erken bıraktın/.test(held.card), 'Yankı with pedal: taps held by the pedal were still called short')
check(/tanesini süresi kadar tuttun/.test(held.card), 'Yankı with pedal: no hold line on the results')
await page.screenshot({ path: `${out}/results-pedal.png`, fullPage: true })

// ---- Faz 18b: Dokunuş, Uyuyan Ejderha, Günün Deşifresi on the fake Clavinova ----

/** Open a map lesson by its title. */
async function openLesson(title) {
  await page.goto(url)
  await settle()
  await page.getByRole('button', { name: title, exact: true }).first().click({ force: true })
  await page.locator('.lesson-peek-go').click()
}

/** Leave the results (a level-up or a new badge may cover them). */
async function results() {
  await page.waitForSelector('.results', { timeout: 30000 })
  await page.waitForTimeout(500)
  while (await page.locator('.overlay .btn').count()) {
    // A card already closing leaves the page under the click.
    await page
      .locator('.overlay .btn')
      .first()
      .click({ timeout: 1000 })
      .catch(() => undefined)
    await page.waitForTimeout(200)
  }
  return page.textContent('.results')
}

/**
 * Play the Dokunuş lesson on screen: `how(step, i)` gives each step's velocity (0–127), how long its keys are held,
 * the time to the next step and pedal moves relative to the step's press ({ at, down }).
 */
async function playTouch(how) {
  await page.waitForFunction(() => window.__dpoTouch)
  const steps = await page.evaluate(() =>
    window.__dpoTouch.steps.map((s) => ({
      keys: s.notes.map((n) => n.midi),
      dyn: s.dyn ?? null,
      hairpin: s.hairpin ?? null,
      art: s.art ?? null,
      pedal: s.pedal ?? null,
      balance: !!s.balance,
      clefs: s.notes.map((n) => n.clef),
    })),
  )
  const plan = steps.map((s, i) => ({ ...s, ...how(s, i, steps) }))
  const ms = await page.evaluate((plan) => {
    const fake = window.__fakeMidi
    let at = 0
    for (const s of plan) {
      const t = at
      s.keys.forEach((k, j) => {
        const v = Array.isArray(s.velocity) ? s.velocity[j] : s.velocity
        setTimeout(() => fake([0x90, k, v]), t + j * 8)
        setTimeout(() => fake([0x80, k, 0]), t + s.hold)
      })
      for (const p of s.pedals ?? []) setTimeout(() => fake([0xb0, 64, p.down ? 127 : 0]), t + p.at)
      at += s.next
    }
    return at
  }, plan)
  await page.waitForTimeout(ms + 200)
  return results()
}

const SOFT = { p: 22, mp: 50, mf: 80, f: 118 }

// The first dynamics lesson asks for the keyboard's softest and loudest strokes.
await openLesson('p ve f')
await page.waitForSelector('[data-calibration="soft"]')
await page.screenshot({ path: `${out}/touch-calibration.png` })
for (const v of [18, 20, 22]) {
  await midi([0x90, 60, v])
  await midi([0x80, 60, 0])
}
await page.waitForSelector('[data-calibration="loud"]')
for (const v of [112, 118, 120]) {
  await midi([0x90, 60, v])
  await midi([0x80, 60, 0])
}
await page.waitForSelector('.game.touch')
const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('dpo-settings')).state.touchRange)
check(saved?.['Digital Piano']?.loud > 0.8, `Dokunuş: the range was not saved per keyboard: ${JSON.stringify(saved)}`)
await page.waitForTimeout(400)
await page.screenshot({ path: `${out}/touch-pf.png` })
let card = await playTouch((s) => ({ velocity: SOFT[s.dyn], hold: 250, next: 450 }))
check(/Dokunuş/.test(card), 'p ve f: no Dokunuş card')
check((await page.locator('.touch-card[data-measured]').count()) === 1, 'p ve f: strength not measured')
check(/p: hafif çalmak/.test(card) && /f: güçlü çalmak/.test(card), 'p ve f: no topics for p and f')
await page.screenshot({ path: `${out}/touch-pf-results.png`, fullPage: true })
// Everything at the same middling strength: the report says what to change.
await page.getByText('Tekrar oyna').click()
card = await playTouch(() => ({ velocity: 70, hold: 250, next: 450 }))
check(/daha (hafif|güçlü) bas/.test(card), `p ve f, all mf: no strength tips: ${card.slice(0, 300)}`)

// Crescendo: each stroke louder than the one before.
await openLesson('Crescendo ve Decrescendo')
let level = 0
card = await playTouch((s) => {
  // Each step 15 louder (crescendo) or softer (decrescendo) than the one before.
  level = s.dyn ? SOFT[s.dyn] : level + (s.hairpin === 'cresc' ? 15 : -15)
  return { velocity: Math.max(10, Math.min(125, level)), hold: 250, next: 420 }
})
check(/Crescendo/.test(card), 'Crescendo: no topic')
check(
  !(await page.locator('.touch-tips li', { hasText: 'Crescendo' }).count()),
  'Crescendo: a rising run was called wrong',
)

// The melody over its accompaniment.
await openLesson('Melodi ve Eşlik')
card = await playTouch((s) => ({
  velocity: s.clefs.map((c) => (c === 'bass' ? 40 : 100)),
  hold: 300,
  next: 450,
}))
check(/Melodi güçlü, eşlik hafif/.test(card), 'Balance: no topic')
check(!/eşliği daha hafif/.test(card), 'Balance: a loud melody was called wrong')

// Legato: the next key goes down 20 ms before the last one comes up.
await openLesson('Legato')
card = await playTouch((s, i, all) => ({
  velocity: 70,
  // A key struck again has to come up first.
  hold: all[i + 1]?.keys[0] === s.keys[0] ? 300 : 420,
  next: 400,
}))
check(/Legato \(bağlı çalmak\)/.test(card), 'Legato: no topic')
check(!/boşluk kaldı|üst üste/.test(card), 'Legato: a joined line was called gapped')
await page.screenshot({ path: `${out}/touch-legato-results.png`, fullPage: true })

// Staccato: short taps.
await openLesson('Staccato')
card = await playTouch(() => ({ velocity: 70, hold: 110, next: 380 }))
check(/Staccato \(kesik çalmak\)/.test(card), 'Staccato: no topic')
check(!/zıplar gibi/.test(card), 'Staccato: short taps were called long')

// Direct pedal: down with the chord, up before the next one.
await openLesson('Doğrudan Pedal')
card = await playTouch(() => ({
  velocity: 70,
  hold: 500,
  next: 800,
  pedals: [
    { at: 30, down: true },
    { at: 700, down: false },
  ],
}))
check(/Doğrudan pedal/.test(card), 'Direct pedal: no topic')
check(!/Pedala tuşlarla|pedalı kaldır/.test(card), `Direct pedal: right pedalling called wrong: ${card.slice(0, 400)}`)

// Legato pedal: lifted as the new chord comes, pressed again right after.
await openLesson('Bağlı Pedal')
await page.waitForFunction(() => window.__dpoTouch)
await page.screenshot({ path: `${out}/touch-pedal.png` })
card = await playTouch((s) => ({
  velocity: 70,
  hold: 600,
  next: 900,
  pedals:
    s.pedal === 'catch'
      ? [{ at: 150, down: true }]
      : [
          { at: 40, down: false },
          { at: 220, down: true },
        ],
}))
check(/Bağlı pedal/.test(card), 'Legato pedal: no topic')
check(
  !/Pedalı (geç|erken)|kaldırmadın|yeniden bas/.test(card),
  `Legato pedal: clean changes called wrong: ${card.slice(0, 400)}`,
)
// Now late: lifted 600 ms after each chord.
await page.getByText('Tekrar oyna').click()
card = await playTouch((s) => ({
  velocity: 70,
  hold: 600,
  next: 900,
  pedals:
    s.pedal === 'catch'
      ? [{ at: 150, down: true }]
      : [
          { at: 600, down: false },
          { at: 700, down: true },
        ],
}))
check(/Pedalı geç kaldırdın/.test(card), 'Legato pedal: a late lift was not called late')
await page.screenshot({ path: `${out}/touch-pedal-results.png`, fullPage: true })

// Uyuyan Ejderha: soft on p, a gong on f; then three hard strokes on p wake the dragon.
await openLesson('Uyuyan Ejderha')
await page.waitForFunction(() => window.__dpoDragon)
await page.waitForTimeout(300)
await page.screenshot({ path: `${out}/dragon.png` })
const playDragon = (loud) =>
  page.evaluate(async (loud) => {
    const g = window.__dpoDragon
    const fake = window.__fakeMidi
    while (!g.done) {
      const r = g.current
      const v = loud ? 118 : r.dyn === 'p' ? 22 : 118
      fake([0x90, r.midi, v])
      fake([0x80, r.midi, 0])
      await new Promise((ok) => setTimeout(ok, 150))
    }
    return { wakes: g.wakes, gongs: g.gongs }
  }, loud)
const calm = await playDragon(false)
check(calm.wakes === 0 && calm.gongs > 0, `Dragon: soft and loud strokes: ${JSON.stringify(calm)}`)
card = await results()
check(/Fısıltı Ustası/.test(card), 'Dragon: no Fısıltı Ustası badge after a calm run')
await page.screenshot({ path: `${out}/dragon-results.png`, fullPage: true })
await page.getByText('Tekrar oyna').click()
await page.waitForFunction(() => window.__dpoDragon && window.__dpoDragon.position === 0)
const loudRun = await playDragon(true)
check(loudRun.wakes > 0, 'Dragon: loud strokes on p never woke it')

// Günün Deşifresi: ten seconds to look, then the piece on the metronome.
await page.goto(url)
await page.waitForSelector('[data-node="sight"]')
check((await page.getAttribute('[data-node="sight"]', 'data-level')) === '1', 'Deşifre: does not start at level 1')
await page.click('[data-sight-daily]')
await page.waitForSelector('[data-sight-preview]')
await page.screenshot({ path: `${out}/sight-preview.png` })
await page.click('[data-sight-ready]')
await page.waitForSelector('.beat-start')
await page.click('.beat-start')
await page.waitForFunction(() => window.__dpoBeat)
const sightMs = await page.evaluate(() => {
  const t = window.__dpoBeat
  const fake = window.__fakeMidi
  for (const r of t.records) {
    if (r.rest || r.demo) continue
    const len = (r.end ?? r.dueAt + t.beatMs) - r.dueAt
    setTimeout(() => fake([0x90, r.target, 80]), r.dueAt - performance.now())
    setTimeout(() => fake([0x80, r.target, 0]), r.dueAt - performance.now() + Math.max(120, len * 0.85))
  }
  return t.endAt - performance.now()
})
await page.waitForTimeout(Math.max(0, sightMs))
card = await results()
check(/Deşifre/.test(card) && /Akış/.test(card), 'Deşifre: no result card')
check(/Akışı bozmadan devam/.test(card), 'Deşifre: no flow topic')
await page.screenshot({ path: `${out}/sight-results.png`, fullPage: true })
const sightSaved = await page.evaluate(
  () =>
    new Promise((ok) => {
      const req = indexedDB.open('dijital-piyano')
      req.onsuccess = () => {
        const get = req.result.transaction('kv').objectStore('kv').get('profile')
        get.onsuccess = () => ok(JSON.parse(get.result.value).state.sight)
      }
    }),
)
check(sightSaved?.days === 1, `Deşifre: the day was not counted: ${JSON.stringify(sightSaved)}`)

// Offline: once the service worker controls the page, the app opens without network.
await page.goto(url)
await page.evaluate(() => navigator.serviceWorker.ready)
await page.reload()
await page.waitForFunction(() => navigator.serviceWorker.controller !== null)
await context.setOffline(true)
await page.reload()
await page.waitForSelector('.home')
await page.getByRole('button', { name: 'Piyanoyla Tanışma', exact: true }).click({ force: true })
await page.locator('.lesson-peek-go').click()
await page.waitForSelector('.theory', { timeout: 5000 }).catch(() => errors.push('Offline: a lesson did not open'))
await page.screenshot({ path: `${out}/offline-lesson.png` })
await context.setOffline(false)

await browser.close()
if (errors.length) {
  console.error('Piano checks failed:', [...new Set(errors)])
  process.exit(1)
}
console.log(`Piano checks passed. Screenshots in ${out}/`)
