// Layout suite: opens one lesson of every game type on a desktop, a phone held upright
// and a phone held sideways, plays a little, checks the layout and takes screenshots.
// Usage: npm run build && npx vite preview --port 4173 & npm run layout [-- <output dir>]
// In Claude Code cloud sessions set CHROMIUM_PATH=/opt/pw-browsers/chromium-1194/chrome-linux/chrome
// LAYOUT_ONLY=space,bird runs only those cases; LAYOUT_VIEWPORTS=phone runs only that viewport.
// LAYOUT_SHARD=2/3 runs one of three parts (CI runs them on separate machines); LAYOUT_LIST=1 only prints the part.
// Writes <out>/rapor.md (a table per game and viewport) and <out>/rapor.json; exits 1 on any error.
import { mkdirSync, writeFileSync } from 'node:fs'
import { chromium } from 'playwright'

const out = process.argv[2] ?? 'layout-screens'
const url = process.env.APP_URL ?? 'http://localhost:4173/'
mkdirSync(out, { recursive: true })

const VIEWPORTS = [
  // A laptop browser window: a 1366×768 screen minus the browser's own bars.
  { id: 'masaustu', name: 'Masaüstü 1366×700', viewport: { width: 1366, height: 700 } },
  { id: 'telefon', name: 'Telefon dikey 390×844', viewport: { width: 390, height: 844 }, mobile: true },
  { id: 'yatay', name: 'Telefon yatay 844×390', viewport: { width: 844, height: 390 }, mobile: true },
  // Dark mode inverts the notation to light ink: every screen with a staff, once.
  {
    id: 'koyu',
    name: 'Masaüstü koyu tema',
    viewport: { width: 1366, height: 700 },
    dark: true,
    cases: [
      'theory',
      'intro',
      'grand',
      'melody',
      'rhythm',
      'song',
      'scale',
      'chord',
      'arpeggio',
      'read-chords',
      'read-piece',
    ],
  },
].filter((v) => !process.env.LAYOUT_VIEWPORTS || process.env.LAYOUT_VIEWPORTS.split(',').includes(v.id))

/**
 * One lesson per game type (plus the variants that stress the layout: a wide keyboard,
 * the grand staff, two-octave scales, games by ear). `area` is the play area that must
 * stay on screen next to the keyboard.
 */
const CASES = [
  { id: 'theory', name: 'Teori kartı ve quiz', title: 'Piyanoyla Tanışma', drive: 'theory', area: '.theory-card' },
  { id: 'intro', name: 'Nota tanıtımı', title: 'Do ve Sol', drive: 'drill', area: '.staff-wrap' },
  { id: 'drill', name: 'Nota alıştırması', title: 'İlk Adımlar', drive: 'drill', area: '.staff-wrap' },
  { id: 'drill-wide', name: 'Geniş klavyeli alıştırma', title: 'Porte Ustası', drive: 'drill', area: '.staff-wrap' },
  { id: 'grand', name: 'Büyük porte', title: 'Büyük Porte', drive: 'drill', area: '.staff-wrap' },
  { id: 'bird', name: 'Nota Kuşu', title: 'Nota Kuşu', drive: 'arcade', area: '.pixi-stage' },
  { id: 'balloon', name: 'Balon Patlatma', title: 'Balon Patlatma', drive: 'arcade', area: '.pixi-stage' },
  { id: 'bar', name: 'Nota Barmeni', title: 'Nota Barmeni', drive: 'arcade', area: '.pixi-stage' },
  { id: 'train', name: 'Nota Treni', title: 'Nota Treni', drive: 'arcade', area: '.pixi-stage' },
  { id: 'frog', name: 'Kurbağa Atlayışı', title: 'Kurbağa Atlayışı', drive: 'arcade', area: '.pixi-stage' },
  { id: 'duet', name: 'Çift Kişilik Davul', title: 'Çift Kişilik Davul', drive: 'duet', area: '.duet-stage' },
  { id: 'chirp', name: 'Kayıp Kuş Sesi', title: 'Kayıp Kuş Sesi', drive: 'arcade', area: '.pixi-stage' },
  { id: 'melody', name: 'İki el melodi', title: 'İki El Birlikte', drive: 'melody', area: '.melody-wrap' },
  { id: 'rhythm', name: 'Ritim (porte)', title: 'Dörtlükler', drive: 'beat', area: '.beat-field' },
  { id: 'echo', name: 'Yankı', title: 'Yankı: İkilikler', drive: 'beat', area: '.beat-field' },
  { id: 'song', name: 'Ritimli şarkı', title: 'Küçük Yıldız', drive: 'beat', area: '.beat-field' },
  { id: 'theory-rhythm', name: 'Ritim teori kartı', title: 'Nokta Ne Yapar?', drive: 'theory', area: '.theory-card' },
  { id: 'dino', name: 'Dino Koşusu', title: 'Dino Koşusu', drive: 'beat', area: '.beat-field' },
  { id: 'drum', name: 'Ritim Davulcusu', title: 'Ritim Davulcusu', drive: 'beat', area: '.beat-field' },
  { id: 'scale', name: 'Gam', title: 'Do Majör', drive: 'melody', area: '.melody-wrap' },
  { id: 'scale-wide', name: 'İki oktav, iki el', title: 'İki Oktav: İki El', drive: 'melody', area: '.melody-wrap' },
  { id: 'ladder', name: 'Gam Merdiveni', title: 'Gam Merdiveni', drive: 'beat', area: '.beat-field' },
  // The memory and ear boards are status strips: no minimum height.
  {
    id: 'memory',
    name: 'Melodi Hafızası',
    title: 'Melodi Hafızası',
    drive: 'memory',
    area: '.memory-board',
    minShare: 0,
  },
  {
    id: 'memory-ear',
    name: 'Kulaktan Hafıza',
    title: 'Kulaktan Hafıza',
    drive: 'memory',
    area: '.memory-board',
    minShare: 0,
  },
  { id: 'chord', name: 'Akor dersi', title: 'Majör Üçlüler', drive: 'chord', area: '.chord-wrap' },
  { id: 'chord-ear', name: 'Kulaktan Akor', title: 'Kulaktan Akor', drive: 'ear', area: '.ear-board', minShare: 0 },
  { id: 'chef', name: 'Akor Aşçısı', title: 'Akor Aşçısı', drive: 'chordArcade', area: '.pixi-stage' },
  { id: 'space', name: 'Uzay Savunması', title: 'Uzay Savunması', drive: 'chordArcade', area: '.pixi-stage' },
  { id: 'chordbar', name: 'Akor Barmeni', title: 'Akor Barmeni', drive: 'chordArcade', area: '.pixi-stage' },
  // Cards with sharps and flats (a key unit): the accidentals must stay on the card.
  { id: 'key-hanon', name: 'Hanon (bemoller)', title: 'Hanon 1: Re♭ Majör', drive: 'waterfall', area: '.beat-field' },
  { id: 'key-space', name: 'Uzay (diyezler)', title: 'Uzay: Fa# Majör', drive: 'chordArcade', area: '.pixi-stage' },
  {
    id: 'key-chordbar',
    name: 'Akor Barmeni (bemoller)',
    title: 'Barmen: Si♭ Majör ve Sol Minör',
    drive: 'chordArcade',
    area: '.pixi-stage',
  },
  { id: 'arpeggio', name: 'Arpej', title: 'Arpejler', drive: 'melody', area: '.melody-wrap' },
  { id: 'surf', name: 'Arpej Sörfü', title: 'Arpej Sörfü', drive: 'beat', area: '.beat-field' },
  // Kulak Dedektifi: answered on buttons (no keyboard) or on the keys.
  {
    id: 'theory-ear',
    name: 'Kulak teori kartı',
    title: 'Aralıklar ve Şarkıları',
    drive: 'theory',
    area: '.theory-card',
  },
  {
    id: 'detective',
    name: 'Kulak Dedektifi (seçenekli)',
    title: 'Bütün Aralıklar',
    drive: 'detective',
    area: '.ear-case',
    minShare: 0,
    keyboard: false,
  },
  {
    id: 'detective-keys',
    name: 'Kulak Dedektifi (klavyeli)',
    title: 'Dedektif: Bütün Oktav',
    drive: 'detective',
    area: '.ear-case',
    minShare: 0,
  },
  {
    id: 'song-memory',
    name: 'Şarkı Hafızası',
    title: 'Şarkı Hafızası: Neşeye Övgü',
    drive: 'memory',
    area: '.memory-board',
    minShare: 0,
  },
  // Nota Şelalesi: the falling notes are the play area, lined up with the keyboard below.
  { id: 'theory-song', name: 'Şelale teori kartı', title: 'Nota Şelalesi', drive: 'theory', area: '.theory-card' },
  {
    id: 'waterfall-wait',
    name: 'Nota Şelalesi (bekleyen, iki el)',
    title: 'Neşeye Övgü: İki El',
    drive: 'waterfall',
    area: '.beat-field',
  },
  { id: 'waterfall', name: 'Nota Şelalesi (ritimli)', title: 'Azizler Yürürken', drive: 'beat', area: '.beat-field' },
  // Etüt Kitaplığı (opened from its map card, `etude` is the lesson id): the score with both staves in both
  // modes, a dense Czerny bar of sixteenths, and the theory card with score pictures.
  {
    id: 'etude-theory',
    name: 'Etüt teori kartı',
    title: 'Partisyonu Okumak',
    etude: 'etude-intro',
    drive: 'theory',
    area: '.theory-card',
  },
  {
    id: 'etude-wait',
    name: 'Etüt (bekleyen, iki porte)',
    title: 'Sol Majör Menüet: İki El',
    etude: 'etude-menuet-g-both',
    drive: 'waterfall',
    area: '.beat-field',
  },
  {
    id: 'etude-czerny',
    name: 'Etüt (on altılıklar)',
    title: 'Czerny 8: İki El',
    etude: 'etude-czerny-8-both',
    drive: 'waterfall',
    area: '.beat-field',
  },
  {
    id: 'etude-five',
    name: 'Etüt (beş parmak, ters yön)',
    title: 'Ayna: Ters Yönde İki El',
    etude: 'etude-five-c-mirror',
    drive: 'waterfall',
    area: '.beat-field',
  },
  {
    id: 'etude-hanon',
    name: 'Etüt (Hanon, iki oktav)',
    title: 'Hanon 1 (iki oktav): Metronomla',
    etude: 'etude-hanon-1-2-both-tempo',
    drive: 'beat',
    area: '.beat-field',
  },
  {
    id: 'etude-pastorale',
    name: 'Etüt (Burgmüller, 6/8)',
    title: 'Kır Şarkısı: İki El',
    etude: 'etude-burg-pastorale-both',
    drive: 'waterfall',
    area: '.beat-field',
  },
  {
    id: 'etude-tempo',
    name: 'Etüt (ritimli, 2/4)',
    title: 'Musette: Metronomla',
    etude: 'etude-musette-tempo',
    drive: 'beat',
    area: '.beat-field',
  },
  // Akor Okuma Atölyesi (opened from its map card, `reading` is the lesson id): chord pictures with marks,
  // picture options, the grand staff, a broken chord split between the hands, bars of real pieces; and a
  // bridge lesson of the chords unit, opened from the map.
  {
    id: 'read-chords',
    name: 'Akor okuma (kartlar, tuş sorusu)',
    title: 'Akor Nedir?',
    reading: 'read-1-1',
    drive: 'reading',
    area: '.theory-card',
    minShare: 0.2,
  },
  {
    id: 'read-picture',
    name: 'Akor okuma (resimli seçenekler)',
    title: 'Kökü Bul, Adını Söyle',
    reading: 'read-1-2',
    drive: 'reading',
    area: '.theory-card',
    minShare: 0.2,
  },
  {
    id: 'read-grand',
    name: 'Akor okuma (iki porte)',
    title: 'Büyük Porte: Kökü Sol El Verir',
    reading: 'read-2-2',
    drive: 'reading',
    area: '.theory-card',
    minShare: 0.2,
  },
  {
    id: 'read-split',
    name: 'Akor okuma (iki ele bölünen arpej)',
    title: 'İki Ele Bölünen Arpej',
    reading: 'read-4-4',
    drive: 'reading',
    area: '.theory-card',
    minShare: 0.2,
  },
  {
    id: 'read-piece',
    name: 'Akor okuma (Bach’ın notası)',
    title: 'Eserden: Bach’ın Prelüdü',
    reading: 'read-4-5',
    drive: 'reading',
    area: '.theory-card',
    minShare: 0.2,
  },
  // Levels 5–8: accompaniments written by rule (a left hand alone, a tune above it), a pedal point over four bars
  // of BWV 999, inverted sevenths with their second marked, cadences and progressions over four bars.
  {
    id: 'read-pattern',
    name: 'Akor okuma (eşlik kalıpları)',
    title: 'Bas ve Akor',
    reading: 'read-5-2',
    drive: 'reading',
    area: '.theory-card',
    minShare: 0.2,
  },
  {
    id: 'read-alberti',
    name: 'Akor okuma (Alberti, ezgili)',
    title: 'Alberti Bası',
    reading: 'read-5-3',
    drive: 'reading',
    area: '.theory-card',
    minShare: 0.2,
  },
  {
    id: 'read-pedal',
    name: 'Akor okuma (org noktası, BWV 999)',
    title: 'Org Noktası',
    reading: 'read-5-6',
    drive: 'reading',
    area: '.theory-card',
    minShare: 0.2,
  },
  {
    id: 'read-seventh',
    name: 'Akor okuma (yedili çevrimleri)',
    title: 'Yedili Çevrimleri',
    reading: 'read-6-2',
    drive: 'reading',
    area: '.theory-card',
    minShare: 0.2,
  },
  {
    id: 'read-cadence',
    name: 'Akor okuma (kadanslar)',
    title: 'Kadanslar',
    reading: 'read-7-3',
    drive: 'reading',
    area: '.theory-card',
    minShare: 0.2,
  },
  {
    id: 'read-progression',
    name: 'Akor okuma (ilerlemeler)',
    title: 'Caz ve Beşliler Çemberi',
    reading: 'read-8-3',
    drive: 'reading',
    area: '.theory-card',
    minShare: 0.2,
  },
  // Level 9, Renkli Akorlar: twins on the grand staff (the left hand decides), ninth chords of five notes.
  {
    id: 'read-twins',
    name: 'Akor okuma (renkli akorlar, ikizler)',
    title: 'Aynı Notalar, İki Ad',
    reading: 'read-9-2',
    drive: 'reading',
    area: '.theory-card',
    minShare: 0.2,
  },
  {
    id: 'read-ninths',
    name: 'Akor okuma (dokuzlu akorlar)',
    title: 'Dokuzlu Akorlar',
    reading: 'read-9-4',
    drive: 'reading',
    area: '.theory-card',
    minShare: 0.2,
  },
  // Level 10, Usta Eserler: Bach's chord map (bars labelled as they are read), the Moonlight Sonata in triplets.
  {
    id: 'read-map',
    name: 'Akor okuma (akor haritası, BWV 846)',
    title: 'Bach’ın Prelüdü Baştan Sona',
    reading: 'read-10-1',
    drive: 'reading',
    area: '.theory-card',
    minShare: 0.2,
  },
  {
    id: 'read-moonlight',
    name: 'Akor okuma (Ay Işığı, üçlemeler)',
    title: 'Ay Işığı Sonatı',
    reading: 'read-10-5',
    drive: 'reading',
    area: '.theory-card',
    minShare: 0.2,
  },
  // Akor Postası: a level-end round (envelopes on the belt, the mailboxes, a wrong box, a golden envelope).
  {
    id: 'read-post',
    name: 'Akor Postası (üç sesli)',
    title: 'Akor Postası 1',
    reading: 'read-1-post',
    drive: 'post',
    area: '.post-belt',
    keyboard: false,
    minShare: 0.15,
  },
  {
    id: 'read-post-pattern',
    name: 'Akor Postası (eşlik kalıpları, altın zarf)',
    title: 'Akor Postası 5',
    reading: 'read-5-post',
    drive: 'post',
    area: '.post-belt',
    keyboard: false,
    minShare: 0.15,
  },
  {
    id: 'read-post-progression',
    name: 'Akor Postası (ilerlemeler)',
    title: 'Akor Postası 8',
    reading: 'read-8-post',
    drive: 'post',
    area: '.post-belt',
    keyboard: false,
    minShare: 0.15,
  },
  {
    id: 'read-post-colour',
    name: 'Akor Postası (renkli akor sembolleri)',
    title: 'Akor Postası 9',
    reading: 'read-9-post',
    drive: 'post',
    area: '.post-belt',
    keyboard: false,
    minShare: 0.15,
  },
  {
    id: 'read-post-masters',
    name: 'Akor Postası (usta eserler, altın zarf)',
    title: 'Akor Postası 10',
    reading: 'read-10-post',
    drive: 'post',
    area: '.post-belt',
    keyboard: false,
    minShare: 0.15,
  },
  {
    id: 'read-bridge',
    name: 'Köprü ders (arpej)',
    title: 'Arpeji Topla',
    drive: 'reading',
    area: '.theory-card',
    minShare: 0.2,
  },
  // Tonlar yolculuğu: the key intro (key signature art), the chords of a key with its long numeral row,
  // a two-hand cadence, six sharps with a double sharp, a song carried into a key.
  { id: 'key-intro', name: 'Ton tanışması', title: 'Si♭ Majör ve Sol Minör', drive: 'theory', area: '.theory-card' },
  { id: 'key-chords', name: 'Gamın akorları', title: 'Fa# Majör Akorları', drive: 'chord', area: '.chord-wrap' },
  { id: 'key-cadence', name: 'Kadanslar (iki el)', title: 'Re♭ Majör: Kadanslar', drive: 'chord', area: '.chord-wrap' },
  { id: 'key-minor', name: 'Sol# minör gamı', title: 'Sol# Minör Gamı', drive: 'melody', area: '.melody-wrap' },
  { id: 'key-piece', name: 'Ton parçası', title: 'Menüet (Fa# Majör)', drive: 'melody', area: '.melody-wrap' },
  // Unit boss: the boss stage before and between the phases, and a phase (a lesson of the unit) on its own screen.
  { id: 'boss', name: 'Ünite boss’u', title: 'Boss: Sol Ejderhası', drive: 'boss', area: '.staff-wrap' },
  // Günün Karışımı (seeded cards): the stage, the reading phase, between the phases, the chord phase.
  {
    id: 'mix',
    name: 'Günün Karışımı',
    title: 'Günün Karışımı’nı başlat',
    drive: 'mix',
    area: '.staff-wrap',
    // The mix card's button starts it at once (no lesson card).
    direct: true,
  },
  // Dokunuş (phase 18b): the signs card, a dynamics lesson and two-hand passages with marks under the notes,
  // Uyuyan Ejderha. Without a MIDI keyboard they open on the piano gate first ("Yine de ekranla dene").
  { id: 'theory-touch', name: 'Dokunuş kartları', title: 'Hafif ve Güçlü', drive: 'theory', area: '.theory-card' },
  { id: 'touch', name: 'Dokunuş (p ve f)', title: 'p ve f', drive: 'touch', area: '.touch-wrap' },
  { id: 'touch-legato', name: 'Legato', title: 'Legato', drive: 'touch', area: '.touch-wrap' },
  { id: 'touch-balance', name: 'Melodi ve eşlik', title: 'Melodi ve Eşlik', drive: 'touch', area: '.touch-wrap' },
  { id: 'touch-pedal', name: 'Pedallı şarkı', title: 'Pedallı Şarkı', drive: 'touch', area: '.touch-wrap' },
  // The cave above the staff is part of the game: the staff alone may be smaller.
  {
    id: 'dragon',
    name: 'Uyuyan Ejderha',
    title: 'Uyuyan Ejderha',
    drive: 'dragon',
    area: '.melody-wrap',
    minShare: 0.2,
  },
  // Günün Deşifresi: the look before the start, then the piece on the metronome from the score.
  {
    id: 'sight',
    name: 'Günün Deşifresi',
    title: 'Günün Deşifresi’ni çal',
    drive: 'sight',
    area: '.beat-field',
    direct: true,
    noReturn: true,
  },
].filter((c) => !process.env.LAYOUT_ONLY || process.env.LAYOUT_ONLY.split(',').includes(c.id))

/**
 * One part of the suite: every case goes to the part with the least work so far, and the checks of the map, the
 * salon and the profile (about as long as SHARED_LOAD cases) to the first part.
 */
const SHARED_LOAD = 8
const [SHARD, SHARDS] = (process.env.LAYOUT_SHARD ?? '1/1').split('/').map(Number)
if (!(SHARD >= 1 && SHARD <= SHARDS)) throw new Error(`LAYOUT_SHARD=${process.env.LAYOUT_SHARD}: use 1/3, 2/3, 3/3`)
const loads = Array.from({ length: SHARDS }, (_, i) => (i ? 0 : SHARED_LOAD))
const MY_CASES = CASES.filter((c) => {
  // Günün Karışımı plays the cards the map checks write to the database.
  const part = c.id === 'mix' ? 0 : loads.indexOf(Math.min(...loads))
  loads[part]++
  return part === SHARD - 1
})
const SHARED = SHARD === 1
if (process.env.LAYOUT_LIST) {
  console.log([...(SHARED ? ['(ortak)'] : []), ...MY_CASES.map((c) => c.id)].join('\n'))
  process.exit(0)
}

/** Smallest white key the keyboard may draw (MIN_WHITE_KEY_PX in PianoKeyboard). */
const MIN_WHITE_KEY_PX = 28
/** Smallest height of the play area, as a share of the viewport height. */
const MIN_AREA_SHARE = 0.25

/**
 * Problems already known and reported to the owner: listed as "bilinen" (🟠) in the report but
 * they do not fail the run. Remove an entry when its fix lands, so the problem fails the run if
 * it comes back. `viewports` / `cases` limit an entry; `match` is tested against the error.
 */
const KNOWN = []

const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {})

/**
 * Layout facts measured in the page: what sticks out sideways, what overlaps, whether the
 * play area and the keyboard are both on screen without scrolling, key sizes, clipped text.
 */
function measure({ area, play, minKey, minShare, keyboard = true }) {
  const vw = window.innerWidth
  const vh = window.innerHeight
  const box = (el) => {
    const r = el.getBoundingClientRect()
    return {
      top: r.top + window.scrollY,
      bottom: r.bottom + window.scrollY,
      left: r.left,
      right: r.right,
      w: r.width,
      h: r.height,
    }
  }
  const visible = (el) => {
    const s = getComputedStyle(el)
    const r = el.getBoundingClientRect()
    return s.visibility !== 'hidden' && s.display !== 'none' && r.width > 0 && r.height > 0
  }
  const errors = []
  const warnings = []
  const facts = { vw, vh, pageHeight: document.documentElement.scrollHeight }

  if (document.documentElement.scrollWidth > vw + 1)
    errors.push(`Sayfa yana taşıyor: ${document.documentElement.scrollWidth} px genişlik, ekran ${vw} px`)

  // Elements sticking out of the screen sideways (inside a scroller is fine).
  const scrolls = (el) => {
    for (let p = el.parentElement; p; p = p.parentElement) {
      const o = getComputedStyle(p).overflowX
      if (o === 'auto' || o === 'scroll' || o === 'hidden' || o === 'clip') return true
    }
    return false
  }
  const outside = []
  for (const el of document.querySelectorAll('.app *')) {
    if (el.closest('.test-tools') || !visible(el)) continue
    const r = el.getBoundingClientRect()
    if ((r.right > vw + 1 || r.left < -1) && !scrolls(el)) outside.push(el)
  }
  // Report the outermost ones only.
  for (const el of outside.filter((e) => !outside.some((o) => o !== e && o.contains(e))).slice(0, 4)) {
    const r = el.getBoundingClientRect()
    errors.push(
      `Ekran dışına taşan öğe: .${[...el.classList].join('.') || el.tagName.toLowerCase()} (${Math.round(r.left)}…${Math.round(r.right)} px)`,
    )
  }

  // Text cut off by its own box.
  for (const el of document.querySelectorAll(
    '.app button, .app .prompt, .app .btn, .app h1, .app h2, .app h3, .app .node-title',
  )) {
    if (el.closest('.test-tools') || !visible(el)) continue
    const s = getComputedStyle(el)
    const clips = ['hidden', 'clip'].includes(s.overflowX) || s.textOverflow === 'ellipsis'
    if (clips && el.scrollWidth > el.clientWidth + 1)
      warnings.push(`Yazı kırpılıyor: "${el.textContent.trim().slice(0, 40)}"`)
  }

  // Start buttons (rhythm, memory, ear lessons) are on screen without scrolling.
  for (const el of document.querySelectorAll('.beat-start, .memory-start, .ear-start, .song-start')) {
    if (!visible(el)) continue
    const r = el.getBoundingClientRect()
    if (r.bottom > vh + 1 || r.top < 0) errors.push(`Başla düğmesi ekranın dışında (${Math.round(r.top)} px)`)
  }

  // Notation is readable: VexFlow draws black ink, and `.staff svg` is inverted to light ink in dark
  // mode, so the box behind the staff must be light in light mode and dark in dark mode.
  const luminance = (color) => {
    const [r, g, b] = (color.match(/[\d.]+/g) ?? []).map(Number)
    return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255
  }
  const backdrop = (el) => {
    for (let p = el; p; p = p.parentElement) {
      const c = getComputedStyle(p).backgroundColor
      const alpha = Number((c.match(/[\d.]+/g) ?? [])[3] ?? 1)
      if (c !== 'transparent' && alpha > 0.5) return { el: p, lum: luminance(c) }
    }
    return { el: document.body, lum: luminance(getComputedStyle(document.body).backgroundColor) }
  }
  for (const svg of document.querySelectorAll('.staff svg')) {
    if (!visible(svg)) continue
    // The ink is whatever the drawing paints (black by default, or a colour the component sets), flipped by the filter.
    const paint = [...svg.querySelectorAll('path, rect:not([data-paper]), line')]
      .map((n) => getComputedStyle(n))
      .find((c) => c.fill !== 'none' || c.stroke !== 'none')
    const inkColor = paint ? (paint.fill !== 'none' ? paint.fill : paint.stroke) : 'rgb(0, 0, 0)'
    const flipped = /invert\(1\)/.test(getComputedStyle(svg).filter)
    const inkLum = flipped ? 1 - luminance(inkColor) : luminance(inkColor)
    const lightInk = inkLum > 0.5
    const bg = backdrop(svg.parentElement)
    if (lightInk ? bg.lum > 0.6 : bg.lum < 0.4)
      errors.push(
        `Porte okunmuyor: ${lightInk ? 'açık' : 'koyu'} mürekkep, ${lightInk ? 'açık' : 'koyu'} zemin (.${[...bg.el.classList].join('.') || bg.el.tagName.toLowerCase()})`,
      )
  }
  // Pictures (theory cards, quiz questions): the drawing stays inside its box, and the box stays clear of the
  // answer buttons (a short screen squeezes the box, and a drawing that keeps its size spills over them).
  for (const art of document.querySelectorAll('.art')) {
    if (!visible(art) || art.closest('.quiz-option')) continue
    const a = art.getBoundingClientRect()
    for (const svg of art.querySelectorAll(':scope svg')) {
      if (!visible(svg) || svg.parentElement.closest('svg')) continue
      const r = svg.getBoundingClientRect()
      const over = Math.max(a.top - r.top, r.bottom - a.bottom, a.left - r.left, r.right - a.right)
      if (over > 2) errors.push(`Resim kutusundan taşıyor: .${[...art.classList].join('.')} (${Math.round(over)} px)`)
    }
    const options = art.closest('.theory-quiz')?.querySelector('.quiz-options')
    if (options && visible(options)) {
      const o = options.getBoundingClientRect()
      if (a.bottom > o.top + 1)
        errors.push(`Resim cevap düğmelerinin üstüne biniyor (${Math.round(a.bottom - o.top)} px)`)
    }
  }
  // The rhythm playhead is placed in the drawing's coordinates: its box must be as wide as the drawing.
  for (const canvas of document.querySelectorAll('.rhythm-canvas')) {
    const svg = canvas.querySelector('svg')
    if (!svg || !visible(svg)) continue
    const c = canvas.getBoundingClientRect().width
    const w = svg.getBoundingClientRect().width
    // The notation takes the room it is given: the width of the play area, or what its height allows.
    const field = canvas.closest('.beat-field')?.getBoundingClientRect()
    if (field && c < Math.min(field.width, (field.height - 40) * 4.6) * 0.8)
      errors.push(
        `Ritim çizgisi alanı doldurmuyor: ${Math.round(c)} px, alan ${Math.round(field.width)}×${Math.round(field.height)}`,
      )
    if (Math.abs(c - w) > 2)
      errors.push(`Ritim çizgisi kutusunu doldurmuyor: ${Math.round(w)} px, kutu ${Math.round(c)} px`)
  }

  if (!play) return { errors, warnings, facts }

  // The play screen: the play area and the keyboard are on screen together, without scrolling.
  const areaEl = [...document.querySelectorAll(area)].find(visible)
  const kb = document.querySelector('.keyboard-scroll')
  if (!areaEl) errors.push(`Oyun alanı (${area}) görünmüyor`)
  if (keyboard && (!kb || !visible(kb))) errors.push('Klavye görünmüyor')
  if (areaEl && kb && visible(kb)) {
    const a = box(areaEl)
    const k = box(kb)
    facts.area = { top: Math.round(a.top), height: Math.round(a.h), width: Math.round(a.w) }
    facts.keyboard = { top: Math.round(k.top), height: Math.round(k.h) }
    if (k.bottom > vh + 1)
      errors.push(`Klavye ekranın altında kalıyor: alt kenarı ${Math.round(k.bottom)} px, ekran ${vh} px`)
    if (a.top < -1) errors.push('Oyun alanının üstü ekranın dışında')
    if (a.bottom > k.top + 1) errors.push(`Oyun alanı klavyenin üstüne biniyor (${Math.round(a.bottom - k.top)} px)`)
    if (a.h < vh * minShare)
      warnings.push(`Oyun alanı küçük: ${Math.round(a.h)} px, ekran yüksekliğinin %${Math.round((a.h / vh) * 100)}'i`)
    if (k.h < 80) warnings.push(`Klavye alçak: ${Math.round(k.h)} px`)
  }
  if (facts.pageHeight > vh + 1)
    errors.push(`Ders ekranı kaydırma istiyor: sayfa ${facts.pageHeight} px, ekran ${vh} px`)

  // Header, prompt, play area and keyboard must not cover one another. The header and the
  // prompt are compared by what they show (their children): sideways they share one line.
  const contentRects = (sel, el) =>
    sel === '.game-top' || sel === '.prompt-row'
      ? [...el.children].filter(visible).map((c) => c.getBoundingClientRect())
      : [el.getBoundingClientRect()]
  const blocks = ['.game-top', '.prompt-row', area, '.beat-ready', '.keyboard-scroll']
    .map((sel) => [sel, [...document.querySelectorAll(sel)].find(visible)])
    .filter(([, el]) => el)
  for (let i = 0; i < blocks.length; i++)
    for (let j = i + 1; j < blocks.length; j++) {
      const [sa, ea] = blocks[i]
      const [sb, eb] = blocks[j]
      if (ea.contains(eb) || eb.contains(ea)) continue
      for (const p of contentRects(sa, ea))
        for (const q of contentRects(sb, eb)) {
          const w = Math.min(p.right, q.right) - Math.max(p.left, q.left)
          const h = Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top)
          if (w > 2 && h > 2) errors.push(`${sa} ile ${sb} üst üste biniyor (${Math.round(w)}×${Math.round(h)} px)`)
        }
    }

  // Keys: wide enough, and the keys of the current prompt are in the visible part of the scroller.
  if (kb && visible(kb)) {
    const whites = [...kb.querySelectorAll('.key.white')]
    const narrow = Math.min(...whites.map((k) => k.getBoundingClientRect().width))
    facts.whiteKey = Math.round(narrow * 10) / 10
    facts.keys = whites.length
    facts.keyboardScrolls = kb.scrollWidth > kb.clientWidth + 1
    if (narrow < minKey - 0.5) errors.push(`Beyaz tuş çok dar: ${facts.whiteKey} px (en az ${minKey})`)
    const view = kb.getBoundingClientRect()
    const wanted = (
      document.querySelector('[data-pending]')?.getAttribute('data-pending') ??
      document.querySelector('.staff-wrap[data-note]')?.getAttribute('data-note') ??
      document.querySelector('.intro[data-intro]')?.getAttribute('data-intro') ??
      ''
    )
      .split(' ')
      .filter(Boolean)
    const keys = wanted.map((midi) => [midi, kb.querySelector(`.key[data-midi="${midi}"]`)])
    for (const [midi, key] of keys) if (!key) errors.push(`İstenen tuş klavyede yok: ${midi}`)
    const rects = keys.filter(([, k]) => k).map(([midi, k]) => [midi, k.getBoundingClientRect()])
    const hidden = rects.filter(([, r]) => r.left < view.left - 1 || r.right > view.right + 1).map(([m]) => m)
    if (hidden.length) {
      // Keys further apart than the visible part (two hands two octaves apart) cannot all show.
      const span = Math.max(...rects.map(([, r]) => r.right)) - Math.min(...rects.map(([, r]) => r.left))
      if (span > view.width + 1)
        warnings.push(
          `İstenen tuşlar (${wanted.join(' ')}) birlikte görünmüyor: ${Math.round(span)} px aralık, klavye ${Math.round(view.width)} px; kaydırmak gerekiyor`,
        )
      else errors.push(`İstenen tuş (${hidden.join(' ')}) klavyenin görünen kısmının dışında`)
    }
  }

  // A Pixi canvas fills its stage (it follows resizes).
  const canvas = areaEl?.querySelector('canvas')
  if (canvas) {
    const c = canvas.getBoundingClientRect()
    // The stage's inner size (without its border).
    const stage = canvas.parentElement
    const s = { width: stage.clientWidth, height: stage.clientHeight }
    if (Math.abs(c.width - s.width) > 2 || Math.abs(c.height - s.height) > 2)
      errors.push(
        `Oyun tuvali alanını doldurmuyor: ${Math.round(c.width)}×${Math.round(c.height)}, alan ${s.width}×${s.height}`,
      )
  }
  return { errors, warnings, facts }
}

/** Open a lesson from the map: tap its node, then Başla on the card that opens. */
/** A finished lesson may sit in a fold of finished lessons (map or Etüt Kitaplığı): open the fold first. */
async function unfold(page, title) {
  await page.evaluate((title) => {
    const node = [...document.querySelectorAll('.home .node, .etudes .etude-row')].find(
      (n) => n.getAttribute('aria-label') === title,
    )
    if (node) return
    const fold = [...document.querySelectorAll('.fold-capsule')].find((f) =>
      JSON.parse(f.dataset.titles).includes(title),
    )
    fold?.click()
  }, title)
}

async function openLesson(page, title) {
  await unfold(page, title)
  await page.getByRole('button', { name: title, exact: true }).click()
  await page.locator('.lesson-peek-go').click()
}

/** Back in the Etüt Kitaplığı after an étude (or the Atölye after a reading lesson): its row is on screen and marked. */
function etudePlace(arg) {
  const { id, attr, where, back } =
    typeof arg === 'string'
      ? { id: arg, attr: 'data-etude', where: 'Etüt Kitaplığı’nda', back: 'Kitaplığa dönünce' }
      : arg
  const row = document.querySelector(`[${attr}="${id}"]`)
  if (!row) return { errors: [`${where} "${id}" yok`], warnings: [] }
  const r = row.getBoundingClientRect()
  const errors = []
  if (r.top < 0 || r.bottom > window.innerHeight) errors.push(`${back} "${id}" ekranda değil`)
  if (!row.classList.contains('back')) errors.push(`"${id}" son çalınan ders olarak işaretli değil`)
  return { errors, warnings: [] }
}

/**
 * Back on the map after a lesson: the lesson's node is on screen, centred unless the page
 * cannot scroll that far, and marked as the one just played.
 */
function mapPlace(title) {
  const vh = window.innerHeight
  const node = [...document.querySelectorAll('.home .node, .home .mix-card button')].find(
    (n) => n.getAttribute('aria-label') === title,
  )
  const step = node?.closest('.path-step, .mix-card')
  if (!step) return { errors: [`Haritada "${title}" düğmesi yok`], warnings: [] }
  const r = node.getBoundingClientRect()
  const offset = Math.round(r.top + r.height / 2 - vh / 2)
  const maxScroll = document.documentElement.scrollHeight - vh
  const clamped = window.scrollY <= 1 || window.scrollY >= maxScroll - 1
  const errors = []
  const warnings = []
  if (r.top < 0 || r.bottom > vh)
    errors.push(`Haritaya dönünce "${title}" ekranda değil (üst kenarı ${Math.round(r.top)} px, ekran ${vh} px)`)
  else if (!clamped && Math.abs(offset) > vh * 0.15)
    errors.push(`Haritaya dönünce "${title}" ortada değil: ortadan ${offset} px`)
  if (!step.classList.contains('back')) warnings.push(`"${title}" az önce oynanan ders diye işaretlenmedi`)
  return { errors, warnings, facts: { returnOffset: offset, scrollY: Math.round(window.scrollY) } }
}

/**
 * Phase 12 needs history the trial runs never keep: spaced-repetition cards that are due (five
 * notes, a chord, a scale) and two lessons last week, written straight into IndexedDB.
 */
function seedSmart() {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open('dijital-piyano')
    open.onerror = () => reject(open.error)
    open.onsuccess = () => {
      const idb = open.result
      const tx = idb.transaction(['review', 'sessions'], 'readwrite')
      const card = (key, kind, label, data, box) => ({
        key,
        kind,
        label,
        data,
        box,
        due: '2000-01-01',
        lastSeen: 0,
        shown: 4,
        firstTry: 2,
        last: 0.5,
      })
      const review = tx.objectStore('review')
      const names = { 60: 'Do4', 62: 'Re4', 64: 'Mi4', 65: 'Fa4', 67: 'Sol4' }
      for (const [midi, name] of Object.entries(names))
        review.put(
          card(
            `note:treble:${midi}`,
            'note',
            `${name} (sol anahtarı)`,
            { kind: 'note', clef: 'treble', midi: +midi },
            1,
          ),
        )
      review.put(
        card(
          'chord:c0:major:0:right',
          'chord',
          'Do Majör',
          { kind: 'chord', root: { letter: 'c', acc: 0 }, quality: 'major', inversion: 0, hands: 'right' },
          2,
        ),
      )
      review.put(
        card(
          'scale:C:major:right:1',
          'scale',
          'Do Majör · sağ el',
          { kind: 'scale', part: { tonic: 'C', type: 'major', hands: 'right' } },
          2,
        ),
      )
      const lastWeek = Date.now() - 7 * 86_400_000
      for (const [i, lessonId] of ['basics-notes-1', 'basics-notes-2'].entries())
        tx.objectStore('sessions').add({
          lessonId,
          at: lastWeek + i * 3_600_000,
          total: 10,
          firstTry: 8 + i,
          accuracy: 0.8 + i / 10,
          avgReactionMs: 1500,
          stars: 2,
          xp: 20,
          failed: false,
        })
      tx.oncomplete = () => resolve(null)
      tx.onerror = () => reject(tx.error)
    }
  })
}

/**
 * Art arda bitmiş dersler (Faz 16): with stars in Başlangıç and the first five treble lessons and test mode
 * off, the finished unit folds into its banner, the five lessons into one capsule and the next lesson stays a
 * node; the capsule opens and folds again. The profile and the setting are put back afterwards.
 */
async function mapFolds(page, snap, vpId) {
  const ids = await page.evaluate(() => {
    const of = (unit, n) =>
      [...document.querySelectorAll(`[data-unit="${unit}"] [data-node]`)]
        .map((e) => e.dataset.node)
        .filter((id) => !id.startsWith('review-'))
        .slice(0, n)
    return [...of('basics', 99), ...of('treble', 5)]
  })
  const kv = (write) =>
    new Promise((resolve, reject) => {
      const open = indexedDB.open('dijital-piyano')
      open.onerror = () => reject(open.error)
      open.onsuccess = () => {
        const store = open.result.transaction('kv', 'readwrite').objectStore('kv')
        const get = store.get('profile')
        get.onsuccess = () => {
          const before = get.result?.value ?? null
          if (write === undefined) return resolve(before)
          const req = write === null ? store.delete('profile') : store.put({ key: 'profile', value: write })
          req.onsuccess = () => resolve(before)
          req.onerror = () => reject(req.error)
        }
      }
    })
  const saved = await page.evaluate(kv)
  const profile = saved ? JSON.parse(saved) : { state: {}, version: 0 }
  const lessons = { ...profile.state.lessons }
  ids.forEach((id, i) => (lessons[id] = { bestStars: 1 + (i % 3), bestAccuracy: 0.9, plays: 1 }))
  await page.evaluate(kv, JSON.stringify({ ...profile, state: { ...profile.state, lessons } }))
  const setTestMode = (on) =>
    page.evaluate((on) => {
      const s = JSON.parse(localStorage.getItem('dpo-settings') ?? '{"state":{},"version":0}')
      s.state.testMode = on
      localStorage.setItem('dpo-settings', JSON.stringify(s))
    }, on)
  await setTestMode(false)
  await page.reload()
  await page.waitForSelector('.fold-capsule')
  const errors = []
  const state = () =>
    page.evaluate(() => ({
      unitFolded: !!document.querySelector('[data-unit="basics"][data-folded]'),
      capsules: [...document.querySelectorAll('[data-unit="treble"] .fold-capsule')].map(
        (c) => c.querySelectorAll('.fold-dot').length,
      ),
      nodes: document.querySelectorAll('[data-unit="treble"] .node:not(.review)').length,
      current: !!document.querySelector('[data-unit="treble"] .node.current'),
      again: !!document.querySelector('[data-unit="treble"] .fold-again'),
    }))
  const folded = await state()
  if (!folded.unitFolded) errors.push('Bitmiş Başlangıç ünitesi katlanmadı')
  if (folded.capsules.join() !== '5')
    errors.push(`Beş bitmiş ders tek kapsül olmalı (${folded.capsules.join() || 'yok'})`)
  if (!folded.current) errors.push('Sıradaki ders (BAŞLA) haritada görünmüyor')
  await page.evaluate(() =>
    document
      .querySelector('[data-unit="treble"] .fold-capsule')
      .scrollIntoView({ block: 'center', behavior: 'instant' }),
  )
  await page.waitForTimeout(400)
  await snap('katlama')
  await page.locator('[data-unit="treble"] .fold-capsule').click()
  const opened = await state()
  if (opened.capsules.length || !opened.again || opened.nodes !== folded.nodes + 5)
    errors.push(`Kapsül açılınca beş ders görünmedi (${opened.nodes - folded.nodes} ders)`)
  await snap('katlama-acik')
  await page.locator('[data-unit="treble"] .fold-again').click()
  if ((await state()).capsules.join() !== '5') errors.push('Açılan kapsül yeniden katlanmadı')
  await page.evaluate(kv, saved)
  await setTestMode(true)
  await page.reload()
  await page.waitForTimeout(800)
  return [{ name: 'katlama', errors, warnings: [], shot: `${vpId}-katlama.png` }]
}

/**
 * Açılış: on every start the opening plays for under a second and leaves the map; a tap skips it at once;
 * with reduced motion it never shows.
 */
async function opening(page, snap) {
  const errors = []
  await page.evaluate(() => localStorage.setItem('dpo-intro', 'on'))
  await page.reload()
  await page.waitForSelector('[data-opening]', { timeout: 3000 }).catch(() => errors.push('Açılış görünmedi'))
  await page.waitForTimeout(450)
  await snap('acilis')
  await page
    .waitForSelector('[data-opening]', { state: 'detached', timeout: 2500 })
    .catch(() => errors.push('Açılış 2,5 saniyede bitmedi'))
  await page.reload()
  await page.waitForSelector('[data-opening]')
  // A tap starts the fade at once (`data-leaving`), well before the opening would end on its own.
  const tapped = await page.evaluate(() => {
    const start = performance.now()
    document.querySelector('[data-opening]').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))
    return new Promise((resolve) => {
      const look = () =>
        document.querySelector('[data-opening][data-leaving]')
          ? resolve(performance.now() - start)
          : performance.now() - start > 1500
            ? resolve(null)
            : requestAnimationFrame(look)
      look()
    })
  })
  if (tapped === null || tapped > 400) errors.push(`Dokununca açılış geçmedi (${tapped ?? 'yok'} ms)`)
  await page
    .waitForSelector('[data-opening]', { state: 'detached', timeout: 2500 })
    .catch(() => errors.push('Dokunduktan sonra açılış kapanmadı'))
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.reload()
  await page.waitForTimeout(300)
  if (await page.$('[data-opening]')) errors.push('Hareketi azalt açıkken açılış gösterildi')
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.evaluate(() => localStorage.setItem('dpo-intro', 'off'))
  await page.reload()
  await page.waitForTimeout(500)
  return [{ name: 'açılış', errors, warnings: [] }]
}

/**
 * Hesap ve arkadaşlar (Faz 17) with the fake cloud: the account panel in Ayarlar after a sign-in, the map's
 * friends card, the Arkadaşlar screen with a friend added by code. Signs out and turns the fake cloud off after.
 */
async function friendsPages(page, snap, vpId) {
  await page.evaluate(() => localStorage.setItem('dpo-cloud', 'fake'))
  await page.reload()
  await page.waitForTimeout(600)
  await page.getByLabel('Ayarlar', { exact: true }).click()
  await page.locator('[data-signin="google"]').click()
  await page.waitForSelector('[data-account="in"][data-sync="ok"]')
  await snap('hesap')
  const checks = [
    {
      ...(await page.evaluate(measure, { play: false, minKey: 0, minShare: 0 })),
      name: 'hesap',
      shot: `${vpId}-hesap.png`,
    },
  ]
  await page.getByLabel('Ayarları kapat').click()
  const week = await page.evaluate(() => {
    const d = new Date()
    const u = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()))
    u.setUTCDate(u.getUTCDate() + 4 - (u.getUTCDay() || 7))
    const w = Math.ceil(((u.getTime() - Date.UTC(u.getUTCFullYear(), 0, 1)) / 86400000 + 1) / 7)
    return `${u.getUTCFullYear()}-W${String(w).padStart(2, '0')}`
  })
  const code = await page.evaluate(
    (week) =>
      window.__dpoFakeCloud.addPlayer({ id: 'ayse', name: 'Ayşe Yılmaz Uzunsoyadlı', week, weekXp: 140, streak: 12 }),
    week,
  )
  await page.locator('[data-node="friends"] .btn').click()
  await page.getByLabel('Arkadaşının kodu').fill(code)
  await page.locator('[data-add-friend]').click()
  await page.waitForSelector('[data-league-row="ayse"]')
  await page.locator('[data-partner="ayse"]').click()
  await page.waitForTimeout(400)
  await snap('arkadaslar', true)
  checks.push({
    ...(await page.evaluate(measure, { play: false, minKey: 0, minShare: 0 })),
    name: 'arkadaslar',
    shot: `${vpId}-arkadaslar.png`,
  })
  await page.getByLabel('Haritaya dön').click()
  await page.waitForSelector('[data-node="friends"]')
  await page.evaluate(() => document.querySelector('[data-node="friends"]').scrollIntoView({ block: 'center' }))
  await snap('arkadas-karti')
  await page.getByLabel('Ayarlar', { exact: true }).click()
  await page.locator('[data-signout]').click()
  await page.getByLabel('Ayarları kapat').click()
  await page.evaluate(() => localStorage.removeItem('dpo-cloud'))
  await page.reload()
  await page.waitForTimeout(600)
  return checks
}

/** The map with the seeded history: last week's summary and the mix card, then the summary closed. */
async function smartMap(page, snap, vpId) {
  await page.evaluate(seedSmart)
  await page.reload()
  // The cards wait for the database: give a busy CI machine more time.
  for (const card of ['.mix-card[data-due="yes"]', '.week-card[data-week="last"]'])
    await page.waitForSelector(card, { timeout: 25000 }).catch((e) => {
      throw new Error(`${card} gelmedi: ${e.message}`)
    })
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.waitForTimeout(300)
  await snap('akilli-harita')
  const checks = [
    {
      ...(await page.evaluate(measure, { play: false, minKey: 0, minShare: 0 })),
      name: 'akilli-harita',
      shot: `${vpId}-akilli-harita.png`,
    },
  ]
  await page.getByLabel('Haftalık özeti kapat').click()
  await page.waitForTimeout(200)
  if (await page.$('.week-card[data-week="last"]'))
    checks.push({ name: 'hafta-kapat', errors: ['Geçen haftanın özeti kapanmadı'], warnings: [] })
  return checks
}

/**
 * Oyun Salonu: the screen from the map card, an endless Nota Kuşu with bass notes, its
 * results with the record, and the way back (to the salon, then to the map).
 */
async function salon(page, snap, vpId, check) {
  await page.getByRole('button', { name: 'Oyun Salonu’na gir', exact: true }).click()
  await page.waitForSelector('.salon-game')
  await snap('salon', true)
  const checks = [{ ...(await check('salon', { play: false })), shot: `${vpId}-salon.png` }]
  await page.click('.salon-game[data-game="space"]')
  await page.click('.salon-skill[data-skill="minör"]')
  await page.waitForTimeout(200)
  await snap('salon-secim')
  checks.push({ ...(await check('salon-secim', { play: false })), shot: `${vpId}-salon-secim.png` })
  await page.click('.salon-game[data-game="bird"]')
  await page.click('.salon-skill[data-skill="fa"]')
  await page.click('.salon-play')
  await page.waitForSelector('.pixi-stage canvas')
  checks.push(
    ...(await DRIVERS.arcade(page, async () => {
      await snap('salon-oyun')
      return {
        ...(await check('salon-oyun', { area: '.pixi-stage', play: true, keyboard: true, minShare: MIN_AREA_SHARE })),
        shot: `${vpId}-salon-oyun.png`,
      }
    })),
  )
  if (!(await page.$('.endless-bar')))
    checks.push({ name: 'sonsuz', errors: ['Sonsuz oyunun şeridi yok'], warnings: [] })
  await page.getByLabel('Dersi bitir').click()
  await page.waitForSelector('.results .record-card')
  await page.waitForTimeout(900)
  await snap('salon-sonuc', true)
  checks.push({ ...(await check('salon-sonuc', { play: false })), shot: `${vpId}-salon-sonuc.png` })
  await page.getByText('Salona dön').click()
  await page.waitForSelector('.salon-game[data-game="bird"].on')
  await page.getByLabel('Haritaya dön').click()
  await page.waitForSelector('.home')
  return checks
}

/** Wait until the map stops gliding (the smooth scroll back to the lesson). */
async function settle(page) {
  await page.waitForSelector('.home')
  await page.waitForTimeout(300)
  let last = -1
  let still = 0
  for (let i = 0; i < 50 && still < 3; i++) {
    const y = await page.evaluate(() => window.scrollY)
    still = y === last ? still + 1 : 0
    last = y
    await page.waitForTimeout(100)
  }
}

/**
 * Coming back to the map: from a lesson left halfway, with reduced motion (no glide: the map
 * must already be there), and from the profile (the map stays where it was).
 */
async function mapReturns(page, snap, vpId) {
  const checks = []
  const top = () => page.evaluate(() => window.scrollTo(0, 0))

  await top()
  await openLesson(page, 'Arpejler')
  await page.waitForSelector('.melody-wrap')
  await page.getByLabel('Dersten çık').click()
  await settle(page)
  await snap('donus-cikis')
  checks.push({ name: 'yarıda çıkış', ...(await page.evaluate(mapPlace, 'Arpejler')), shot: `${vpId}-donus-cikis.png` })

  await top()
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await openLesson(page, 'Majör Üçlüler')
  await page.waitForSelector('.chord-wrap')
  await page.getByLabel('Dersi bitir').click()
  await page.waitForSelector('.results')
  await page.getByText('Derslere dön').click()
  await page.waitForSelector('.home')
  await page.waitForTimeout(50)
  await snap('donus-azhareket')
  checks.push({
    name: 'hareket azaltılmış',
    ...(await page.evaluate(mapPlace, 'Majör Üçlüler')),
    shot: `${vpId}-donus-azhareket.png`,
  })
  await page.emulateMedia({ reducedMotion: null })

  // Clicked from the page so Playwright does not scroll to the buttons first.
  const before = await page.evaluate(() => {
    window.scrollTo(0, document.documentElement.scrollHeight / 2)
    return Math.round(window.scrollY)
  })
  await page.evaluate(() => document.querySelector('[aria-label="Profil"]').click())
  await page.waitForSelector('.profile, [aria-label="Geri"]')
  await page.evaluate(() => document.querySelector('[aria-label="Geri"]').click())
  await settle(page)
  const after = await page.evaluate(() => Math.round(window.scrollY))
  checks.push({
    name: 'profilden dönüş',
    errors: Math.abs(after - before) > 2 ? [`Profilden dönünce harita ${before} px yerine ${after} px'de`] : [],
    warnings: [],
    facts: { before, after },
  })
  return checks
}

/**
 * The map's top bar stays at the top while the map scrolls, and its ⚙️ button opens the
 * settings sheet: on screen, scrollable to its last setting, closed with ✕.
 */
async function topBar(page, snap, vpId) {
  const checks = []
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight / 2))
  await page.waitForTimeout(200)
  await snap('ust-menu')
  const bar = await page.evaluate(() => {
    const r = document.querySelector('.top-bar').getBoundingClientRect()
    const gear = document.querySelector('[aria-label="Ayarlar"]').getBoundingClientRect()
    return { top: Math.round(r.top), bottom: Math.round(r.bottom), gear: gear.top >= 0 && gear.bottom <= r.bottom }
  })
  checks.push({
    name: 'yapışkan menü',
    errors: [
      ...(Math.abs(bar.top) > 1 ? [`Kaydırınca üst menü ekranın üstünde değil (${bar.top} px)`] : []),
      ...(bar.gear ? [] : ['⚙️ düğmesi üst menüde görünmüyor']),
    ],
    warnings: [],
    facts: { topBarHeight: bar.bottom - bar.top },
    shot: `${vpId}-ust-menu.png`,
  })

  // Clicked from the page so Playwright does not scroll first: the bar must work where it is.
  await page.evaluate(() => document.querySelector('[aria-label="Ayarlar"]').click())
  await page.waitForSelector('.settings-sheet .settings')
  await page.waitForTimeout(300)
  await snap('ayarlar')
  const sheet = await page.evaluate(() => {
    const vh = window.innerHeight
    const vw = window.innerWidth
    const panel = document.querySelector('.settings-sheet .settings').getBoundingClientRect()
    const close = document.querySelector('[aria-label="Ayarları kapat"]').getBoundingClientRect()
    const errors = []
    if (panel.left < -1 || panel.right > vw + 1)
      errors.push(`Ayarlar paneli yana taşıyor (${Math.round(panel.left)}…${Math.round(panel.right)} px)`)
    if (close.top < 0 || close.bottom > vh) errors.push('Ayarları kapatma düğmesi ekranda değil')
    return { errors, height: Math.round(panel.height) }
  })
  // The last setting can be reached by scrolling the sheet.
  await page.locator('.settings-sheet .backup').scrollIntoViewIfNeeded()
  const lastVisible = await page.evaluate(() => {
    const r = document.querySelector('.settings-sheet .backup').getBoundingClientRect()
    return r.top < window.innerHeight && r.bottom > 0
  })
  if (!lastVisible) sheet.errors.push('Ayarların sonuna (İlerlemeyi taşı) kaydırılamıyor')
  checks.push({
    name: 'ayarlar paneli',
    errors: sheet.errors,
    warnings: [],
    facts: { height: sheet.height },
    shot: `${vpId}-ayarlar.png`,
  })
  // Görünüm: each choice must reach the page root and the browser bar at once; 'system' follows the device.
  const themeErrors = []
  for (const choice of ['dark', 'light', 'system']) {
    await page.evaluate((c) => document.querySelector(`[data-theme-choice="${c}"]`).click(), choice)
    await page.waitForTimeout(100)
    if (choice === 'dark') await snap('tema-koyu')
    const got = await page.evaluate(() => ({
      theme: document.documentElement.dataset.theme,
      bar: document.querySelector('meta[name="theme-color"]')?.getAttribute('content'),
      device: matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light',
      bg: getComputedStyle(document.body).backgroundColor,
    }))
    const want = choice === 'system' ? got.device : choice
    if (got.theme !== want) themeErrors.push(`Tema "${choice}" seçilince sayfa ${got.theme} (beklenen ${want})`)
    if (got.bar !== (want === 'dark' ? '#131f24' : '#58cc02'))
      themeErrors.push(`Tema "${choice}": tarayıcı çubuğu ${got.bar}`)
    const dark = got.bg === 'rgb(19, 31, 36)'
    if (dark !== (want === 'dark')) themeErrors.push(`Tema "${choice}": arka plan ${got.bg}`)
  }
  checks.push({ name: 'tema seçimi', errors: themeErrors, warnings: [], shot: `${vpId}-tema-koyu.png` })
  await page.getByLabel('Ayarları kapat').click()
  if (await page.$('.settings-sheet'))
    checks.push({ name: 'ayarları kapat', errors: ['✕ ayarları kapatmadı'], warnings: [] })
  await page.evaluate(() => window.scrollTo(0, 0))
  return checks
}

/** Press keys from the page `gapMs` apart (two hands at once need separate pointers). */
async function press(page, keys, gapMs = 20, holdMs = 120) {
  await page.evaluate(
    ({ keys, gap, hold }) =>
      keys.forEach((midi, k) =>
        window.setTimeout(() => {
          const el = document.querySelector(`.key[data-midi="${midi}"]`)
          if (!el) return
          el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 60 + k, isPrimary: k === 0 }))
          window.setTimeout(
            () => el.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 60 + k })),
            hold,
          )
        }, k * gap),
      ),
    { keys, gap: gapMs, hold: holdMs },
  )
  await page.waitForTimeout(keys.length * gapMs + holdMs + 80)
}

/**
 * Play a little of the lesson the way a learner would, then leave it at a moment worth a
 * screenshot. Returns extra findings (like invaders whose card is cut off at the top).
 */
const DRIVERS = {
  /**
   * Akor okuma: the first card, then questions answered right one after another (never the last one, the
   * lesson ends with "Dersi bitir"), a screenshot of each kind met: chords, picture options, a bar of a
   * piece, a key question, a broken chord gathered once answered.
   */
  async reading(page, shot) {
    await page.waitForSelector('.theory-card, .theory-quiz')
    await page.waitForTimeout(400)
    const checks = []
    if (await page.$('.theory-card')) checks.push(await shot('kart', '.theory-card', false))
    for (let i = 0; i < 20 && (await page.$('.theory-card')); i++) await page.click('.theory-next')
    const seen = new Set()
    for (let i = 0; i < 14; i++) {
      await page.waitForSelector('.theory-quiz')
      await page.waitForFunction(() => window.__dpoTheory && !window.__dpoTheory.solved)
      await page.waitForTimeout(300)
      const st = await page.evaluate(() => window.__dpoTheory)
      const kind =
        st.type === 'key'
          ? 'tus'
          : (await page.$('.quiz-options.pictures'))
            ? 'resim'
            : (await page.$('.theory-quiz .art-score'))
              ? 'eser'
              : 'akor'
      if (!seen.has(kind)) {
        seen.add(kind)
        // A key question: the picture is the play area, and it stays above the keyboard.
        checks.push(await shot(kind, st.type === 'key' ? '.theory-quiz .art' : '.theory-quiz', st.type === 'key'))
      }
      if (st.question >= st.questions - 1) break
      if (st.type === 'choice') await page.click(`.quiz-option[data-option="${st.answer}"]`)
      else {
        const key = await page.$$eval(
          '.key',
          (els, pc) => els.map((e) => Number(e.dataset.midi)).find((m) => m % 12 === pc),
          st.answer,
        )
        await page.click(`.key[data-midi="${key}"]`)
      }
      if (!seen.has('toplandi') && (await page.$('.theory-quiz .gathered'))) {
        seen.add('toplandi')
        await page.waitForTimeout(700)
        checks.push(await shot('toplandi', '.theory-quiz', false))
      }
      await page.waitForFunction((q) => window.__dpoTheory?.question !== q, st.question, { timeout: 5000 })
    }
    return checks
  },
  async post(page, shot) {
    const state = () =>
      page.evaluate(() => {
        const g = window.__dpoPost
        return g?.current
          ? { index: g.current.index, box: g.current.box, boxes: g.shift.boxes.length, golden: !!g.current.golden }
          : null
      })
    const next = async (after) => {
      await page.waitForFunction((i) => window.__dpoPost?.current && window.__dpoPost.current.index !== i, after, {
        timeout: 8000,
      })
      await page.waitForTimeout(350)
      return state()
    }
    let st = await next(-1)
    const checks = [await shot('zarf', '.post-belt', false)]
    // A wrong box first: it shakes and stays closed, the envelope stays on the belt.
    await page.click(`.post-box[data-box="${(st.box + 1) % st.boxes}"]`)
    await page.waitForTimeout(250)
    checks.push(await shot('yanlis', '.post-belt', false))
    await page.click(`.post-box[data-box="${st.box}"]`)
    let golden = false
    for (let i = 0; i < 12 && !golden; i++) {
      st = await next(st.index)
      if (st.golden) {
        golden = true
        checks.push(await shot('altin', '.post-belt', false))
      }
      await page.click(`.post-box[data-box="${st.box}"]`)
    }
    const hasGolden = await page.evaluate(() => window.__dpoPost.deck.golden.length > 0)
    if (!golden && hasGolden)
      checks.push({ name: 'altın zarf', errors: [], warnings: ['On iki zarfta altın zarf gelmedi'] })
    return checks
  },
  async theory(page, shot) {
    await page.waitForSelector('.theory-card')
    await page.waitForTimeout(300)
    const checks = [await shot('kart')]
    for (let i = 0; i < 20 && (await page.$('.theory-card')); i++) await page.click('.theory-next')
    await page.waitForSelector('.theory-quiz')
    await page.waitForTimeout(300)
    checks.push(await shot('quiz', '.theory-quiz'))
    return checks
  },
  async drill(page, shot) {
    await page.waitForSelector('.staff svg')
    for (let i = 0; i < 3; i++) {
      const intro = await page.getAttribute('.intro', 'data-intro', { timeout: 200 }).catch(() => null)
      const target = intro ?? (await page.getAttribute('.staff-wrap', 'data-note'))
      await page.click(`.key[data-midi="${target}"]`)
      await page.waitForTimeout(intro ? 800 : 550)
    }
    return [await shot()]
  },
  async touch(page, shot) {
    const checks = []
    if (
      await page
        .waitForSelector('[data-piano-gate], .touch-wrap .staff svg')
        .then((el) => el.getAttribute('data-piano-gate'))
    ) {
      checks.push(await shot('hazir', '.touch-gate-card'))
      await page.click('[data-gate-try]')
    }
    await page.waitForSelector('.touch-wrap .staff svg')
    for (let i = 0; i < 4; i++) {
      const pending = await page.getAttribute('.touch-wrap', 'data-pending')
      if (pending) await press(page, pending.split(' ').map(Number), 25)
      await page.waitForTimeout(200)
    }
    checks.push(await shot())
    return checks
  },
  async dragon(page, shot) {
    const checks = []
    await page.waitForSelector('[data-piano-gate]')
    checks.push(await shot('hazir', '.touch-gate-card'))
    await page.click('[data-gate-try]')
    await page.waitForSelector('.dragon .staff svg')
    for (let i = 0; i < 3; i++) {
      const pending = await page.getAttribute('.dragon .melody-wrap', 'data-pending')
      if (pending) await press(page, pending.split(' ').map(Number))
      await page.waitForTimeout(250)
    }
    checks.push(await shot())
    return checks
  },
  async sight(page, shot) {
    await page.waitForSelector('[data-sight-preview]')
    await page.waitForTimeout(300)
    const checks = [await shot('hazir-bak', '.sight-preview')]
    await page.click('[data-sight-ready]')
    checks.push(...(await DRIVERS.beat(page, shot)))
    return checks
  },
  async melody(page, shot) {
    await page.waitForSelector('.melody-wrap .staff svg')
    for (let i = 0; i < 5; i++) {
      const pending = await page.getAttribute('.melody-wrap', 'data-pending')
      if (pending) await press(page, pending.split(' ').map(Number), 25)
      await page.waitForTimeout(200)
    }
    return [await shot()]
  },
  async chord(page, shot) {
    await page.waitForSelector('.chord-wrap .staff svg')
    for (let i = 0; i < 2; i++) {
      const pending = await page.getAttribute('.chord-wrap', 'data-pending')
      if (pending) await press(page, pending.split(' ').map(Number))
      await page.waitForTimeout(250)
    }
    return [await shot()]
  },
  async ear(page, shot) {
    const checks = [await shot('hazir', '.card, .ear-board')]
    await page.getByRole('button', { name: /Dinlemeye başla/ }).click()
    await page.waitForSelector('.ear-board[data-pending]:not([data-pending=""])')
    await press(page, (await page.getAttribute('.ear-board', 'data-pending')).split(' ').map(Number))
    await page.waitForTimeout(400)
    checks.push(await shot())
    return checks
  },
  async detective(page, shot) {
    const checks = [await shot('hazir')]
    await page.click('.ear-start')
    const answer = async (wrong = false) => {
      await page.waitForFunction(() => window.__dpoEar?.heard(), null, { timeout: 15000 })
      const { id, keys, options } = await page.evaluate(() => {
        const p = window.__dpoEar.session.current
        return { id: p.answer, keys: !p.options, options: p.options?.map((o) => o.id) ?? [] }
      })
      const pick = wrong ? (keys ? String(Number(id) === 60 ? 62 : 60) : options.find((o) => o !== id)) : id
      await page.click(keys ? `.key[data-midi="${pick}"]` : `[data-option="${pick}"]`)
    }
    await answer()
    await page.waitForTimeout(400)
    checks.push(await shot('cozuldu'))
    await answer(true)
    await page.waitForTimeout(500)
    checks.push(await shot())
    return checks
  },
  async memory(page, shot) {
    const checks = [await shot('hazir')]
    await page.click('.memory-start')
    await page.waitForFunction(() => window.__dpoMemory?.phase === 'play', null, { timeout: 15000 })
    for (let i = 0; i < 3; i++) {
      const expected = await page.evaluate(() => window.__dpoMemory?.expected)
      if (expected == null) break
      await page.click(`.key[data-midi="${expected}"]`)
      await page.waitForTimeout(150)
    }
    await page.waitForTimeout(500)
    checks.push(await shot())
    return checks
  },
  async arcade(page, shot) {
    await page.waitForSelector('.pixi-stage canvas')
    const until = Date.now() + 6000
    while (Date.now() < until) {
      const target = await page.evaluate(() => {
        const g = window.__dpoArcade
        if (!g) return null
        if ('pad' in g) return g.pad?.state === 'floating' && g.pad.since > 0.4 ? g.pad.record.target : null
        if ('wagons' in g) return g.front && g.front.x < 0.75 ? g.front.record.target : null
        if ('nests' in g) return g.waiting?.record.target ?? null
        if ('customers' in g) {
          const next = g.waiting.sort((a, b) => b.x - a.x)[0]
          return next && next.x > 0.3 ? next.record.target : null
        }
        if ('pipes' in g) return g.current?.record.answeredAt === null ? g.current.record.target : null
        const up = g.flying.sort((a, b) => a.y - b.y)[0]
        return up && up.y < 0.4 ? up.record.target : null
      })
      if (target !== null) await page.click(`.key[data-midi="${target}"]`)
      await page.waitForTimeout(150)
    }
    return [await shot()]
  },
  async chordArcade(page, shot) {
    await page.waitForSelector('.pixi-stage canvas')
    const extra = []
    // Uzay Savunması: how long each invader's card is cut off by the top edge after it appears.
    const space = await page.evaluate(() => 'invaders' in (window.__dpoChordArcade ?? {}))
    if (space) extra.push(await spaceEntry(page))
    const until = Date.now() + 7000
    while (Date.now() < until) {
      const notes = await page.evaluate(() => {
        const g = window.__dpoChordArcade
        if (!g) return null
        const t =
          'invaders' in g
            ? g.urgent && g.urgent.y > 0.15
              ? g.urgent
              : null
            : 'customers' in g
              ? g.urgent && g.urgent.x > 0.15
                ? g.urgent
                : null
              : g.cooking
        return t ? t.record.chord.notes.map((n) => n.midi) : null
      })
      if (notes) await press(page, notes)
      await page.waitForTimeout(200)
    }
    return [await shot(), ...extra]
  },
  async boss(page, shot) {
    await page.waitForSelector('.boss-arena .boss-go')
    const checks = [await shot('arena', '.boss-arena')]
    await page.click('.boss-go')
    // Phase 1 is a note drill: play it to the end.
    await page.waitForSelector('.staff-wrap[data-note]')
    checks.push(await shot())
    for (let i = 0; i < 40 && !(await page.$('.boss-arena')); i++) {
      const target = await page.getAttribute('.staff-wrap', 'data-note', { timeout: 1500 }).catch(() => null)
      if (target) await page.click(`.key[data-midi="${target}"]`)
      await page.waitForTimeout(450)
    }
    await page.waitForSelector('.game.boss[data-stage="between"]')
    await page.waitForTimeout(1200)
    checks.push(await shot('arena-arasi', '.boss-arena'))
    // Phase 2 (Balon Patlatma) starts; "Dersi bitir" then ends the whole fight.
    await page.click('.boss-go')
    await page.waitForSelector('.pixi-stage canvas')
    await page.waitForTimeout(600)
    return checks
  },
  async mix(page, shot) {
    await page.waitForSelector('.game.mix .boss-go')
    const checks = [await shot('arena', '.boss-arena')]
    await page.click('.boss-go')
    await page.waitForSelector('.staff-wrap[data-note]')
    checks.push(await shot())
    for (let i = 0; i < 40 && !(await page.$('.game.mix')); i++) {
      const target = await page.getAttribute('.staff-wrap', 'data-note', { timeout: 1500 }).catch(() => null)
      if (target) await page.click(`.key[data-midi="${target}"]`)
      await page.waitForTimeout(450)
    }
    await page.waitForSelector('.game.mix[data-stage="between"]')
    await page.waitForTimeout(600)
    checks.push(await shot('arena-arasi', '.boss-arena'))
    // The chord phase; "Dersi bitir" then ends the whole mix.
    await page.click('.boss-go')
    await page.waitForSelector('.chord-wrap')
    await page.waitForTimeout(500)
    checks.push(await shot('akor', '.chord-wrap'))
    return checks
  },
  async waterfall(page, shot) {
    await page.waitForSelector('.song-start')
    const checks = [await shot('hazir')]
    await page.click('.song-start')
    await page.waitForFunction(() => window.__dpoSong?.session?.waiting)
    for (let i = 0; i < 4; i++) {
      await page.waitForFunction(() => window.__dpoSong.session.waiting)
      await press(page, await page.evaluate(() => window.__dpoSong.session.pending))
      await page.waitForTimeout(250)
    }
    await page.waitForTimeout(300)
    checks.push(await shot())
    return checks
  },
  async duet(page, shot) {
    await page.waitForSelector('.duet-ready .beat-start')
    const checks = [await shot('hazir')]
    await page.click('.beat-start')
    await page.waitForFunction(() => window.__dpoDuet)
    const r = await page.evaluate(() => window.__dpoDuet.rounds[0].answerStart - performance.now())
    // Mid-answer of the first round: Notiş's call shown as ghosts, the taps landing.
    await page.waitForTimeout(r + 800)
    for (let i = 0; i < 2; i++) {
      await page.click('.key[data-midi]')
      await page.waitForTimeout(300)
    }
    checks.push(await shot())
    return checks
  },
  async beat(page, shot) {
    await page.waitForSelector('.beat-start')
    const checks = [await shot('hazir')]
    await page.click('.beat-start')
    await page.waitForFunction(() => window.__dpoBeat)
    const lengthMs = await page.evaluate(() => {
      const t = window.__dpoBeat
      // Kept so the presses still due are cancelled when the lesson ends early.
      window.__layoutTimers = []
      for (const r of t.records) {
        if (r.rest || r.demo) continue
        const timer = window.setTimeout(() => {
          const el = document.querySelector(`.key[data-midi="${r.target}"]`)
          if (!el) return
          const pointerId = 100 + r.target
          el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId, isPrimary: true }))
          window.setTimeout(() => el.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId })), 40)
        }, r.dueAt - performance.now())
        window.__layoutTimers.push(timer)
      }
      return t.endAt - performance.now()
    })
    await page.waitForTimeout(Math.min(lengthMs * 0.35, 9000))
    checks.push(await shot())
    await page.evaluate(() => window.__layoutTimers.forEach((t) => window.clearTimeout(t)))
    return checks
  },
}

/**
 * Uzay Savunması: follow the first invader from the moment it appears and measure, with the
 * scene's own geometry (scene.ts: unit, card at y + 0.28 unit, name 0.52 unit above), how
 * long the card and the name stay cut off by the top of the stage.
 */
async function spaceEntry(page) {
  const samples = await page.evaluate(async () => {
    const g = window.__dpoChordArcade
    const stage = document.querySelector('.pixi-stage').getBoundingClientRect()
    const unit = Math.min((stage.width / 3) * 0.42, stage.height * 0.14)
    const seen = []
    const start = performance.now()
    while (performance.now() - start < 6000) {
      const inv = g.invaders.find((i) => i.index === 0)
      if (inv && inv.state === 'flying')
        seen.push({
          t: performance.now(),
          card: inv.y * stage.height + unit * 0.28,
          name: inv.y * stage.height - unit * 0.9,
        })
      if (seen.length && (!inv || inv.state !== 'flying' || seen.at(-1).name >= 0)) break
      await new Promise((r) => setTimeout(r, 50))
    }
    return seen
  })
  if (!samples.length) return { name: 'giriş', errors: [], warnings: ['Uzay Savunması: ilk istilacı görülemedi'] }
  const first = samples[0].t
  const cardIn = samples.find((s) => s.card >= 0)
  const nameIn = samples.find((s) => s.name >= 0)
  const cardS = cardIn ? (cardIn.t - first) / 1000 : null
  const nameS = nameIn ? (nameIn.t - first) / 1000 : null
  const warnings = []
  if (cardS === null || cardS > 0.3)
    warnings.push(
      `Uzay Savunması: akor kartı ekrana girerken üstte kırpılıyor; tamamı ${cardS === null ? '6 sn içinde' : `${cardS.toFixed(1)} sn sonra`} görünüyor (akor adı ${nameS === null ? '6 sn’den sonra' : `${nameS.toFixed(1)} sn sonra`})`,
    )
  return {
    name: 'giriş',
    errors: [],
    warnings,
    facts: { spaceCardVisibleAfterS: cardS, spaceNameVisibleAfterS: nameS },
  }
}

/** Run every case in one viewport, in its own browser context. */
async function runViewport(vp) {
  const context = await browser.newContext({
    viewport: vp.viewport,
    isMobile: !!vp.mobile,
    hasTouch: !!vp.mobile,
    deviceScaleFactor: 1,
    colorScheme: vp.dark ? 'dark' : 'light',
  })
  await context.addInitScript(() => {
    localStorage.setItem('dpo-welcomed', '1')
    if (localStorage.getItem('dpo-intro') === null) localStorage.setItem('dpo-intro', 'off')
    // Oyun arası Notiş would cover every game the first time: the intro has its own check.
    if (localStorage.getItem('dpo-intros') === null) localStorage.setItem('dpo-intros', 'off')
  })
  const page = await context.newPage()
  page.setDefaultTimeout(10000)
  const pageErrors = []
  page.on('pageerror', (e) => pageErrors.push(e.message))
  // Piano samples and speech voices cannot load without network; ignore those.
  page.on(
    'console',
    (m) =>
      m.type() === 'error' &&
      !/ERR_FAILED|ERR_TUNNEL|ERR_INTERNET|ERR_NAME/.test(m.text()) &&
      pageErrors.push(m.text()),
  )
  const results = []
  const check = async (name, opts) => {
    const args = { minKey: MIN_WHITE_KEY_PX, minShare: MIN_AREA_SHARE, ...opts }
    let r = await page.evaluate(measure, args)
    // A Pixi canvas follows its stage one resize later: on a busy machine measure once more before failing.
    if (r.errors.some((e) => e.startsWith('Oyun tuvali'))) {
      await page.waitForTimeout(400)
      r = await page.evaluate(measure, args)
    }
    return { name, ...r }
  }
  const snap = (file, fullPage = false) => page.screenshot({ path: `${out}/${vp.id}-${file}.png`, fullPage })

  await page.goto(url)
  await page.waitForTimeout(800)
  // Test mode opens every lesson and gives "Dersi bitir".
  await page.getByLabel('Ayarlar', { exact: true }).click()
  await page.getByText('Test modu:').click()
  await page.getByLabel('Ayarları kapat').click()
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.waitForTimeout(300)
  if (SHARED) {
    await snap('harita')
    results.push({ id: 'harita', name: 'Ders haritası', checks: [await check('harita', { play: false })] })
    const menu = { id: 'ust-menu', name: 'Üst menü ve ayarlar', checks: [] }
    results.push(menu)
    try {
      menu.checks.push(...(await topBar(page, snap, vp.id)))
    } catch (e) {
      menu.checks.push({
        name: 'çalıştırma',
        errors: [`Üst menü denenemedi: ${e.message.split('\n')[0]}`],
        warnings: [],
      })
      await page.goto(url)
      await page.waitForTimeout(800)
    }

    const intro = { id: 'acilis', name: 'Açılış animasyonu', checks: [] }
    results.push(intro)
    try {
      intro.checks.push(...(await opening(page, snap)))
    } catch (e) {
      intro.checks.push({
        name: 'çalıştırma',
        errors: [`Açılış denenemedi: ${e.message.split('\n')[0]}`],
        warnings: [],
      })
      await page.goto(url)
      await page.waitForTimeout(800)
    }

    const folds = { id: 'katlama', name: 'Bitmiş dersleri katlama (harita)', checks: [] }
    results.push(folds)
    try {
      folds.checks.push(...(await mapFolds(page, snap, vp.id)))
    } catch (e) {
      folds.checks.push({
        name: 'çalıştırma',
        errors: [`Katlama denenemedi: ${e.message.split('\n')[0]}`],
        warnings: [],
      })
      await snap('katlama-hata')
      await page.goto(url)
      await page.waitForTimeout(800)
    }

    const social = { id: 'arkadaslar', name: 'Hesap ve arkadaşlar', checks: [] }
    results.push(social)
    try {
      social.checks.push(...(await friendsPages(page, snap, vp.id)))
    } catch (e) {
      social.checks.push({
        name: 'çalıştırma',
        errors: [`Hesap denenemedi: ${e.message.split('\n')[0]}`],
        warnings: [],
      })
      await snap('arkadaslar-hata')
      await page.evaluate(() => localStorage.removeItem('dpo-cloud'))
      await page.goto(url)
      await page.waitForTimeout(800)
    }

    const smart = { id: 'akilli', name: 'Günün Karışımı ve haftalık özet (harita)', checks: [] }
    results.push(smart)
    try {
      smart.checks.push(...(await smartMap(page, snap, vp.id)))
    } catch (e) {
      smart.checks.push({
        name: 'çalıştırma',
        errors: [`Harita kartları denenemedi: ${e.message.split('\n')[0]}`],
        warnings: [],
      })
      await snap('akilli-hata')
      await page.goto(url)
      await page.waitForTimeout(800)
    }

    if (!vp.cases && (!process.env.LAYOUT_ONLY || process.env.LAYOUT_ONLY.split(',').includes('salon'))) {
      const hall = { id: 'salon', name: 'Oyun Salonu', checks: [] }
      results.push(hall)
      const before = pageErrors.length
      try {
        hall.checks.push(...(await salon(page, snap, vp.id, check)))
      } catch (e) {
        hall.checks.push({
          name: 'çalıştırma',
          errors: [`Salon denenemedi: ${e.message.split('\n')[0]}`],
          warnings: [],
        })
        await snap('salon-hata')
        await page.goto(url)
        await page.waitForTimeout(800)
      }
      if (pageErrors.length > before)
        hall.checks.push({
          name: 'konsol',
          errors: pageErrors.slice(before).map((e) => `Sayfa hatası: ${e}`),
          warnings: [],
        })
    }
  }

  for (const c of MY_CASES.filter((c) => !vp.cases || vp.cases.includes(c.id))) {
    const before = pageErrors.length
    const entry = { id: c.id, name: c.name, title: c.title, checks: [] }
    results.push(entry)
    try {
      if (c.direct) await page.getByRole('button', { name: c.title, exact: true }).click()
      else if (c.etude) {
        await page.locator('[data-node="etudes"] button').click()
        await page.locator(`[data-etude="${c.etude}"]`).click()
        await page.locator('.lesson-peek-go').click()
      } else if (c.reading) {
        await page.locator('[data-node="workshop"] button').click()
        await page.waitForSelector('.workshop')
        if (c.id === 'read-chords') {
          await page.waitForTimeout(300)
          await snap('atolye')
          entry.checks.push({ ...(await check('atolye', { play: false })), shot: `${vp.id}-atolye.png` })
        }
        await page.locator(`[data-reading="${c.reading}"]`).click()
        await page.locator('.lesson-peek-go').click()
      } else await openLesson(page, c.title)
      await page.waitForTimeout(400)
      const shot = async (suffix = '', area = c.area, withKeys = undefined) => {
        const file = `${c.id}${suffix ? `-${suffix}` : ''}`
        await snap(file)
        // Before the lesson starts (ready cards, the boss stage) only the page itself is checked.
        const play = !suffix.startsWith('hazir') && !suffix.startsWith('arena')
        // Theory cards have no keyboard; the quiz has one only for "press the key" questions.
        const keyboard = withKeys ?? c.keyboard ?? c.drive !== 'theory'
        const minShare = c.minShare ?? MIN_AREA_SHARE
        return { ...(await check(file, { area, play, keyboard, minShare })), shot: `${vp.id}-${file}.png` }
      }
      entry.checks.push(...(await DRIVERS[c.drive](page, shot)))
      await page.getByLabel('Dersi bitir').click()
      await page.waitForSelector('.results')
      await page.waitForTimeout(900)
      await snap(`${c.id}-sonuc`, true)
      entry.checks.push({ ...(await check(`${c.id}-sonuc`, { play: false })), shot: `${vp.id}-${c.id}-sonuc.png` })
      // A lesson of the Atölye goes back to the Atölye.
      await page.getByText(c.reading ? 'Atölye’ye dön' : 'Derslere dön').click()
      if (c.etude) {
        await page.waitForSelector('.etudes')
        await page.waitForTimeout(300)
        // Études come back to the Etüt Kitaplığı at the lesson just played, then to the map.
        entry.checks.push({ name: `${c.id}-donus`, ...(await page.evaluate(etudePlace, c.etude)) })
        await page.getByLabel('Haritaya dön').click()
        await settle(page)
      } else if (c.reading) {
        await page.waitForSelector('.workshop')
        await page.waitForTimeout(300)
        // The same for the Akor Okuma Atölyesi.
        entry.checks.push({
          name: `${c.id}-donus`,
          ...(await page.evaluate(etudePlace, {
            id: c.reading,
            attr: 'data-reading',
            where: 'Atölye’de',
            back: 'Atölye’ye dönünce',
          })),
        })
        await page.getByLabel('Haritaya dön').click()
        await settle(page)
      } else if (!c.noReturn) {
        await settle(page)
        entry.checks.push({ name: `${c.id}-donus`, ...(await page.evaluate(mapPlace, c.title)) })
      } else await settle(page)
    } catch (e) {
      entry.checks.push({ name: 'çalıştırma', errors: [`Ders oynanamadı: ${e.message.split('\n')[0]}`], warnings: [] })
      await snap(`${c.id}-hata`)
      // Back to the map for the next case.
      await page.goto(url)
      await page.waitForTimeout(800)
    }
    if (pageErrors.length > before)
      entry.checks.push({
        name: 'konsol',
        errors: pageErrors.slice(before).map((e) => `Sayfa hatası: ${e}`),
        warnings: [],
      })
  }

  if (SHARED) {
    const returns = { id: 'donus', name: 'Haritaya dönüş', checks: [] }
    results.push(returns)
    try {
      returns.checks.push(...(await mapReturns(page, snap, vp.id)))
    } catch (e) {
      returns.checks.push({
        name: 'çalıştırma',
        errors: [`Dönüş denenemedi: ${e.message.split('\n')[0]}`],
        warnings: [],
      })
      await page.goto(url)
      await page.waitForTimeout(800)
    }

    await page.getByLabel('Profil').click()
    await page.waitForTimeout(500)
    await snap('profil', true)
    results.push({ id: 'profil', name: 'Profil', checks: [await check('profil', { play: false })] })
  }
  await context.close()
  return { viewport: vp, results }
}

const runs = await Promise.all(VIEWPORTS.map(runViewport))
await browser.close()

// Known problems become "bilinen" entries: reported, but they do not fail the run.
for (const run of runs)
  for (const r of run.results)
    for (const c of r.checks) {
      c.known = []
      c.errors = c.errors.filter((e) => {
        const k = KNOWN.find(
          (k) =>
            (!k.viewports || k.viewports.includes(run.viewport.id)) &&
            (!k.cases || k.cases.includes(r.id)) &&
            k.match.test(e),
        )
        if (k) c.known.push(`${e} (bilinen: ${k.note})`)
        return !k
      })
    }

// Report: one row per game, one column per viewport.
const count = (r, key) => r.checks.reduce((n, c) => n + c[key].length, 0)
const ids = runs[0].results.map((r) => r.id)
const lines = [
  '# Görünüm testi raporu',
  '',
  '✅ sorun yok · ⚠️ uyarı (bakılmalı, testi düşürmez) · 🟠 bilinen sorun (raporlandı, testi düşürmez) · ❌ hata',
  '',
  `Uygulama: ${url} · ${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC`,
  '',
  `| Ekran | ${runs.map((r) => r.viewport.name).join(' | ')} |`,
  `| --- | ${runs.map(() => '---').join(' | ')} |`,
]
for (const id of ids) {
  const cells = runs.map((run) => {
    const r = run.results.find((x) => x.id === id)
    if (!r) return '–'
    const e = count(r, 'errors')
    const k = count(r, 'known')
    const w = count(r, 'warnings')
    return e ? `❌ ${e} hata` : k ? `🟠 ${k} bilinen` : w ? `⚠️ ${w} uyarı` : '✅'
  })
  lines.push(`| ${runs[0].results.find((x) => x.id === id).name} | ${cells.join(' | ')} |`)
}
lines.push('', '## Ayrıntılar', '')
for (const run of runs) {
  const bad = run.results.filter((r) => count(r, 'errors') + count(r, 'known') + count(r, 'warnings'))
  if (!bad.length) continue
  lines.push(`### ${run.viewport.name}`, '')
  for (const r of bad)
    for (const c of r.checks)
      for (const [mark, list] of [
        ['❌', c.errors],
        ['🟠', c.known],
        ['⚠️', c.warnings],
      ])
        for (const msg of list)
          lines.push(`- ${mark} **${r.name}** (${c.name}${c.shot ? `, \`${c.shot}\`` : ''}): ${msg}`)
  lines.push('')
}
writeFileSync(`${out}/rapor.md`, lines.join('\n'))
writeFileSync(`${out}/rapor.json`, JSON.stringify(runs, null, 2))

const errors = runs.flatMap((run) =>
  run.results.flatMap((r) => r.checks.flatMap((c) => c.errors.map((e) => `${run.viewport.id} ${r.id}: ${e}`))),
)
console.log(lines.join('\n'))
if (errors.length) {
  console.error(`\nLayout suite failed with ${errors.length} errors.`)
  process.exit(1)
}
console.log(`\nLayout suite passed. Screenshots and report in ${out}/`)
