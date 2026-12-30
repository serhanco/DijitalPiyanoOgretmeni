// The report of an Akor Okuma Atölyesi lesson: right on the first try by
// what was asked, and by the kind of chord read (its colour, inversion,
// staff, how it was written, the accompaniment pattern) when a lesson mixes
// them; the answers said
// instead of the right ones and why they tempted (the lowest note taken for
// the root…), the reading time against the last lessons, and the chords read
// as review cards. Pure.

import { type ChordQuality, INVERSION_LABELS, QUALITY_LABELS } from '../../music/chords'
import { solfegeName } from '../../music/notes'
import { type CardResult, readKey, readLabel } from '../../progress/srs'
import { avg, type CategoryStat, type SessionSummary } from '../noteHunter/summary'
import { type QuestionRecord, summarizeQuiz, type TheorySpec } from '../theory/quiz'
import { type Ask, SPEED_STEP_MS, type Texture, type Trap } from './meta'
import { PATTERNS } from './patterns'
import type { ReadingTip } from './tips'
import { READ_STAFF_NAMES } from './voicing'

export interface ReadingSummary {
  /** Average time to a right first answer, ms (null when none was timed). */
  avgMs: number | null
  /** The same over the last reading lessons, to compare with. */
  previousMs: number | null
  fastestMs: number | null
  /** Wrong answers by what made them tempting, the most first. */
  traps: { trap: Trap; count: number; label: string; tip: string }[]
  /** The right answer and what was said instead, the most often first. */
  confusions: { right: string; said: string; count: number }[]
  /** The chords read, for the review cards. */
  cards: CardResult[]
  /** A practical tip of the lesson's level (okurken or çalarken), added by the screen. */
  tip?: ReadingTip
}

export const TRAP_TEXT: Record<Trap, { label: string; tip: string }> = {
  bass: {
    label: 'En alttaki notayı kök sandın',
    tip: 'Önce boşluğu bul: kök, boşluğun hemen üstündeki notadır.',
  },
  colour: {
    label: 'Majörle minörü karıştırdın',
    tip: 'Kökten üçlüye yarım sesleri say: 4 ise majör, 3 ise minör. Diyez ve bemollere bak.',
  },
  shared: {
    label: 'İki notası ortak akoru seçtin',
    tip: 'Üç notanın üçünü de oku; iki nota tutuyor diye acele etme.',
  },
  inversion: {
    label: 'Çevrimi karıştırdın',
    tip: 'En alttaki notaya bak: kök mü, üçlü mü, beşli mi?',
  },
  neighbour: {
    label: 'Bir çizgi ya da aralık kaydın',
    tip: 'En alttaki notayı bildiğin bir notadan (Orta Do, anahtarın notası) sayarak bul.',
  },
  triad: {
    label: 'Yedili akoru üç sesli sandın',
    tip: 'Farklı notaları say: dört nota varsa akor yedilidir. Kökten yukarı dördüncü nota (yedili) adına eklenir: Sol7.',
  },
  relative: {
    label: 'Majör tonla paralel minörünü karıştırdın',
    tip: 'Aynı donanım iki tonu gösterir. Son akora ve minörün yükselen 7. basamağına (La minörde Sol#) bak.',
  },
  added: {
    label: 'Eklenen bir notayı gözden kaçırdın (ya da fazladan saydın)',
    tip: 'Farklı notaları say: üç nota üç sesli, dört nota 6, 7 ya da add9, beş nota 9’lu akordur. Sonra eklenen notanın kökten uzaklığına bak.',
  },
  twin: {
    label: 'Aynı notaların öteki adını seçtin',
    tip: 'Aynı notalar iki akor olabilir (Do sus2 ile Sol sus4, Do6 ile La Minör 7). En alttaki notaya bak: kök odur.',
  },
  sus: {
    label: 'sus2 ile sus4’ü karıştırdın',
    tip: 'Kökten yukarı say: ikinci nota hemen bir adım yukarıdaysa sus2, iki adım (dörtlü) yukarıdaysa sus4. İkisinde de üçlü yoktur.',
  },
  degree: {
    label: 'Dereceyi bir basamak kaydırdın',
    tip: 'Tonun notasından (I) başlayıp harf harf say: Sol Majörde Sol I, La ii, Si iii, Do IV, Re V.',
  },
}

/** Asks where the chord's colour and inversion are part of the answer. */
const COLOUR_ASKS: Ask[] = ['name', 'quality', 'symbol', 'picture']
const INVERSION_ASKS: Ask[] = ['name', 'root', 'inversion', 'symbol', 'picture', 'bass', 'gap']
const TEXTURE_NAMES: Record<Texture, string> = {
  block: 'Blok akor',
  broken: 'Kırık akor',
  piece: 'Eserden',
  pattern: 'Kalıp alıştırması',
}
/** The colours by name ("Sol7" is a dominant seventh: its own label says only "7"). */
const COLOUR_NAMES: Record<ChordQuality, string> = {
  ...QUALITY_LABELS,
  dom7: 'Dominant 7',
  aug: 'Artık akor',
  maj6: 'Altılı (6)',
  min6: 'Minör altılı (m6)',
  dom9: 'Dokuzlu (9)',
  maj9: 'Majör 9',
  min9: 'Minör 9',
  power: 'Güç akoru (5)',
}

/** Categories of one dimension of the chords read, when the lesson had more than one value of it. */
function dimension(
  records: QuestionRecord[],
  value: (i: number) => { id: string; label: string } | null,
): CategoryStat[] {
  const groups = new Map<string, CategoryStat>()
  records.forEach((r, i) => {
    const v = value(i)
    if (!v) return
    const g = groups.get(v.id) ?? { id: v.id, label: v.label, shown: 0, firstTry: 0, accuracy: 0 }
    g.shown++
    if (!r.wrong.length) g.firstTry++
    g.accuracy = g.firstTry / g.shown
    groups.set(v.id, g)
  })
  return groups.size > 1 ? [...groups.values()] : []
}

const secs = (ms: number) => `${(ms / 1000).toFixed(1).replace('.', ',')} sn`

export function summarizeReading(
  spec: TheorySpec,
  records: QuestionRecord[],
  previousMs: number | null = null,
): SessionSummary {
  const base = summarizeQuiz(spec, records)
  const meta = spec.questions.map((q) => q.read)
  const chordOf = (i: number) => meta[i]?.chord

  const perCategory = [
    ...base.perCategory,
    ...dimension(records, (i) => {
      const c = chordOf(i)
      return c && COLOUR_ASKS.includes(meta[i]!.ask)
        ? { id: `colour-${c.quality}`, label: `Renk: ${COLOUR_NAMES[c.quality]}` }
        : null
    }),
    ...dimension(records, (i) => {
      const c = chordOf(i)
      return c && INVERSION_ASKS.includes(meta[i]!.ask)
        ? { id: `inv-${c.inversion}`, label: INVERSION_LABELS[c.inversion] }
        : null
    }),
    ...dimension(records, (i) => {
      const staff = meta[i]?.texture !== 'piece' ? meta[i]?.staff : undefined
      return staff ? { id: `staff-${staff}`, label: `Anahtar: ${READ_STAFF_NAMES[staff]}` } : null
    }),
    ...dimension(records, (i) => {
      const t = meta[i]?.texture
      return t ? { id: `texture-${t}`, label: TEXTURE_NAMES[t] } : null
    }),
    // The accompaniment pattern the chord was read in (or asked for).
    ...dimension(records, (i) => {
      const p = meta[i]?.pattern
      return p ? { id: `pattern-${p}`, label: `Kalıp: ${PATTERNS[p].label}` } : null
    }),
  ]

  // Why the wrong answers tempted, and what was said instead.
  const trapCounts = new Map<Trap, number>()
  const confusions = new Map<string, { right: string; said: string; count: number }>()
  records.forEach((r, i) => {
    const q = spec.questions[i]
    for (const w of r.wrong) {
      // Akor Postası: a letter lost on the belt was not a wrong answer said.
      if (w < 0) continue
      const trap = q.type === 'choice' ? q.read?.traps?.[w] : undefined
      if (trap) trapCounts.set(trap, (trapCounts.get(trap) ?? 0) + 1)
      const right = q.type === 'choice' ? q.options[q.answer] : solfegeName(q.pitchClass + 60, false)
      const said = q.type === 'choice' ? q.options[w] : solfegeName(w, false)
      const key = `${right}|${said}`
      const had = confusions.get(key)
      confusions.set(key, { right, said, count: (had?.count ?? 0) + 1 })
    }
  })
  const traps = [...trapCounts.entries()]
    .map(([trap, count]) => ({ trap, count, ...TRAP_TEXT[trap] }))
    .sort((a, b) => b.count - a.count)

  // Reading time: right first answers only (a wrong one was a guess, not a reading).
  const times = records.flatMap((r) => (r.ms !== null && !r.wrong.length ? [r.ms] : []))
  const avgMs = avg(times)
  const fastestMs = times.length ? Math.min(...times) : null

  // Review cards: each chord read (not the bars of pieces or the questions about a single note).
  const cards = new Map<string, CardResult>()
  records.forEach((r, i) => {
    const m = meta[i]
    if (!m?.chord || m.noCard || !m.staff) return
    const c = m.chord
    const data = { kind: 'read' as const, root: c.root, quality: c.quality, inversion: c.inversion, staff: m.staff }
    const key = readKey(data)
    const had = cards.get(key)
    const shown = (had?.shown ?? 0) + 1
    const right = (had ? had.accuracy * had.shown : 0) + (r.wrong.length ? 0 : 1)
    cards.set(key, {
      key,
      label: readLabel(data),
      data,
      shown,
      accuracy: right / shown,
    })
  })

  const weak = [...perCategory].filter((c) => c.shown >= 2).sort((a, b) => a.accuracy - b.accuracy)[0]
  const faster = avgMs !== null && previousMs !== null && previousMs - avgMs > SPEED_STEP_MS
  const speed = faster ? ` Okuman da hızlandı: ${secs(avgMs!)} (önceki ${secs(previousMs!)}).` : ''
  const message =
    base.accuracy === 1
      ? `Hepsini ilk bakışta okudun!${speed}`
      : base.accuracy >= 0.75
        ? `Çok iyi!${weak && weak.accuracy < 1 ? ` Yalnızca “${weak.label}” biraz zorladı (%${Math.round(weak.accuracy * 100)}).` : ''}${speed}`
        : `İyi bir başlangıç.${weak ? ` “${weak.label}” konusunu kartlardan bir daha oku ve dersi yeniden dene.` : ''}${traps[0] ? ` İpucu: ${traps[0].tip}` : ''}`

  return {
    ...base,
    avgReactionMs: avgMs,
    perCategory,
    message,
    reading: {
      avgMs,
      previousMs,
      fastestMs,
      traps,
      confusions: [...confusions.values()].sort((a, b) => b.count - a.count).slice(0, 4),
      cards: [...cards.values()],
    },
  }
}
