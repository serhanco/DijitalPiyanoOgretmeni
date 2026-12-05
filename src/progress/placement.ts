// Yerleştirme sınavı: "biraz biliyorum" diyen öğrenci için. Each section is a
// ladder of short probes made of the unit's own lessons (shortened, like a
// boss phase). A probe played at PLACE_PASS or better opens its unit up to
// the lesson it names and leads to the next, harder probe; a miss or a skip
// ends the section. Placing opens lessons, it never gives stars: the stars,
// XP and badges are still earned by playing. Pure.

import { mergedTopics } from '../games/boss/report'
import type { NoteLesson } from '../games/noteHunter/lessons'
import { avg, type CategoryStat, type SessionSummary } from '../games/noteHunter/summary'
import { isUnlocked, openStars, UNITS } from './curriculum'

export const PLACEMENT_LESSON_ID = 'placement'
/** A probe passes with this accuracy (and its hearts left). */
export const PLACE_PASS = 0.8

export type SectionId = 'basics' | 'treble' | 'bass' | 'rhythm' | 'rhythm2' | 'hands' | 'scales' | 'chords' | 'ear'

export interface ProbeDef {
  /** The unit lesson the probe is made of. */
  from: string
  /** Shortens the lesson. */
  patch?: (l: NoteLesson) => Partial<NoteLesson>
  /** Passed: every lesson of the unit up to and including this one is opened. */
  opens: string
  /** What a pass says ("Dörtlük ve ikilikler"). */
  label: string
}

export interface SectionDef {
  id: SectionId
  title: string
  /** Sections whose first probe must pass before this one is asked. */
  needs: SectionId[]
  /** Optional sections can be left out at the start (the ear). */
  optional?: boolean
  probes: ProbeDef[]
}

const length = (n: number) => () => ({ length: n, introduce: undefined, focus: undefined })
const bars = (n: number) => (l: NoteLesson) => ({ rhythm: { ...l.rhythm!, bars: n, tempoLadder: undefined } })
const draw = (n: number) => (l: NoteLesson) => ({ length: n, chords: { ...l.chords!, draw: n } })
const firstPart = (l: NoteLesson) => ({
  ...(l.scales && { scales: l.scales.slice(0, 1) }),
  ...(l.melodies && { melodies: l.melodies.slice(0, 1) }),
})
const cases = (n: number) => (l: NoteLesson) => {
  const count = Math.max(1, Math.ceil(n / l.ear!.cases.length))
  return { length: n, ear: { ...l.ear!, cases: l.ear!.cases.map((c) => ({ ...c, count })) } }
}

export const SECTIONS: SectionDef[] = [
  {
    id: 'basics',
    title: 'Klavye ve ilk oktav',
    needs: [],
    probes: [{ from: 'basics-notes-4', patch: length(10), opens: 'basics-durations', label: "Do'dan İnce Do'ya" }],
  },
  {
    id: 'treble',
    title: 'Sol anahtarı',
    needs: ['basics'],
    probes: [
      { from: 'treble-2', patch: length(10), opens: 'treble-bird-1', label: 'Bir oktav' },
      { from: 'treble-5', patch: length(12), opens: 'treble-train-2', label: 'Ek çizgilere kadar' },
    ],
  },
  {
    id: 'bass',
    title: 'Fa anahtarı',
    needs: ['basics'],
    probes: [
      { from: 'bass-2', patch: length(10), opens: 'bass-bird-1', label: "Orta Do'ya kadar" },
      { from: 'bass-5', patch: length(12), opens: 'bass-bird-2', label: 'Ek çizgilere kadar' },
    ],
  },
  {
    id: 'rhythm',
    title: 'Ritim 1',
    needs: ['basics'],
    probes: [
      { from: 'rhythm-2', patch: bars(2), opens: 'rhythm-tune-ode-simple', label: 'Dörtlük ve ikilikler' },
      { from: 'rhythm-4', patch: bars(2), opens: 'rhythm-review-1', label: 'Birlikler ve esler' },
    ],
  },
  {
    id: 'rhythm2',
    title: 'Ritim 2',
    needs: ['rhythm'],
    probes: [
      { from: 'rhythm-3', patch: bars(2), opens: 'rhythm-tune-frere', label: 'Sekizlikler' },
      { from: 'rhythm-waltz', patch: bars(2), opens: 'rhythm-tune-minuet', label: 'Üç dörtlük' },
      { from: 'rhythm-dotted', patch: bars(2), opens: 'rhythm-review-2', label: 'Noktalı notalar' },
    ],
  },
  {
    id: 'hands',
    title: 'İki el',
    needs: ['treble', 'bass'],
    probes: [
      { from: 'grand-2', patch: length(10), opens: 'grand-melody-1', label: 'Büyük porte' },
      { from: 'grand-hands-2', patch: firstPart, opens: 'grand-hands-2', label: 'İki el birlikte' },
    ],
  },
  {
    id: 'scales',
    title: 'Gamlar',
    needs: ['treble'],
    probes: [
      { from: 'scale-g-right', patch: firstPart, opens: 'scale-d-a', label: 'Sağ elle majör gamlar' },
      { from: 'scale-parallel', patch: firstPart, opens: 'scale-ladder-hands', label: 'İki elle gam' },
      { from: 'scale-minor-hands', patch: firstPart, opens: 'scale-tempo-2', label: 'Minör gamlar' },
    ],
  },
  {
    id: 'chords',
    title: 'Akorlar',
    needs: ['treble'],
    probes: [
      { from: 'chord-minor', patch: draw(6), opens: 'chord-ear', label: 'Majör ve minör üçlüler' },
      { from: 'chord-inversions-read', patch: draw(6), opens: 'surf-1', label: 'Çevrimler' },
      { from: 'progression-hands', opens: 'progression-pop', label: 'İki elle akor yürüyüşü' },
      { from: 'chord-sevenths', patch: draw(6), opens: 'chord-bar-2', label: 'Yedili akorlar' },
    ],
  },
  {
    id: 'ear',
    title: 'Kulak',
    needs: ['basics'],
    optional: true,
    probes: [
      { from: 'ear-pitch-3', patch: cases(6), opens: 'ear-song-1', label: 'Notaları kulaktan bulma' },
      { from: 'ear-int-all', patch: cases(8), opens: 'ear-memory-reverse', label: 'Aralıklar' },
      { from: 'ear-chord-2', patch: cases(6), opens: 'ear-final', label: 'Akor renkleri' },
    ],
  },
]

export interface Probe {
  section: SectionId
  /** Index in the section's ladder. */
  step: number
  label: string
  lesson: NoteLesson
}

const unitOf = (id: SectionId) => UNITS.find((u) => u.id === id)!
const probeId = (section: SectionId, step: number) => `placement-${section}-${step + 1}`

/** A section's probes as lessons to play. */
export function probesOf(def: SectionDef): Probe[] {
  const unit = unitOf(def.id)
  return def.probes.map((p, step) => {
    const base = unit.lessons.find((l) => l.id === p.from)
    if (!base) throw new Error(`Placement ${def.id}: no lesson ${p.from}`)
    if (!unit.lessons.some((l) => l.id === p.opens)) throw new Error(`Placement ${def.id}: no lesson ${p.opens}`)
    const lesson: NoteLesson = { ...base, ...p.patch?.(base), id: probeId(def.id, step), title: base.title }
    return { section: def.id, step, label: p.label, lesson }
  })
}

/** What happened to a probe: its accuracy, or skipped ("bunu bilmiyorum"). */
export type ProbeResult = { accuracy: number; failed: boolean } | 'skip'

/** Results by probe id (`placement-<section>-<n>`). */
export type Results = Record<string, ProbeResult>

const passed = (r: ProbeResult | undefined) => !!r && r !== 'skip' && !r.failed && r.accuracy >= PLACE_PASS

/** How far a section got: the number of probes passed in a row from the first. */
export function sectionLevel(def: SectionDef, results: Results): number {
  let n = 0
  while (n < def.probes.length && passed(results[probeId(def.id, n)])) n++
  return n
}

/** True when the section's ladder is over: all passed, or one missed or skipped. */
function sectionOver(def: SectionDef, results: Results): boolean {
  const level = sectionLevel(def, results)
  return level === def.probes.length || results[probeId(def.id, level)] !== undefined
}

/**
 * The next probe to play, or null when the test is over. Sections go in order; a section waits for the
 * first probe of each section it needs, and is left out when one of them was not passed. `leftOut` are
 * sections the learner chose not to take (the optional ear).
 */
export function nextProbe(results: Results, leftOut: SectionId[] = []): Probe | null {
  for (const def of SECTIONS) {
    if (leftOut.includes(def.id)) continue
    const ready = def.needs.every(
      (n) =>
        sectionLevel(
          SECTIONS.find((d) => d.id === n)!,
          results,
        ) > 0,
    )
    if (!ready || sectionOver(def, results)) continue
    return probesOf(def)[sectionLevel(def, results)]
  }
  return null
}

/** Every probe in the order it could be asked, for the plan shown at the start. */
export function plannedSections(leftOut: SectionId[] = []): SectionDef[] {
  return SECTIONS.filter((d) => !leftOut.includes(d.id))
}

/** The lessons a finished test opens: each unit up to the lesson its highest passed probe names. Bosses stay. */
export function placedLessons(results: Results): string[] {
  const out: string[] = []
  for (const def of SECTIONS) {
    const level = sectionLevel(def, results)
    if (!level) continue
    const unit = unitOf(def.id)
    const end = unit.lessons.findIndex((l) => l.id === def.probes[level - 1].opens)
    out.push(
      ...unit.lessons
        .slice(0, end + 1)
        .filter((l) => l.kind !== 'boss')
        .map((l) => l.id),
    )
  }
  return out
}

export type Verdict = 'known' | 'partial' | 'start' | 'skipped' | 'locked'

export interface SectionResult {
  id: SectionId
  title: string
  verdict: Verdict
  /** The labels of the probes passed. */
  passed: string[]
  /** The probe that stopped the section, if one did. */
  stoppedAt?: string
  /** Lessons of the unit the test opened. */
  opened: number
  /** The unit's first lesson still to play (where to start), if any. */
  startAt?: string
}

export interface PlacementSummary {
  sections: SectionResult[]
  /** Every lesson opened. */
  opened: string[]
}

/** Each section's verdict and where to start in its unit. */
export function placementResults(results: Results, leftOut: SectionId[] = []): PlacementSummary {
  const opened = placedLessons(results)
  const sections = SECTIONS.map((def): SectionResult => {
    const level = sectionLevel(def, results)
    const asked = def.probes.some((_, i) => results[probeId(def.id, i)] !== undefined)
    const unit = unitOf(def.id)
    const mine = unit.lessons.filter((l) => opened.includes(l.id))
    const startAt = unit.lessons.find((l) => l.kind !== 'boss' && !opened.includes(l.id))?.id
    const stopped = results[probeId(def.id, level)]
    return {
      id: def.id,
      title: def.title,
      verdict:
        leftOut.includes(def.id) || (asked && level === 0 && stopped === 'skip')
          ? 'skipped'
          : !asked
            ? 'locked'
            : level === def.probes.length
              ? 'known'
              : level > 0
                ? 'partial'
                : 'start',
      passed: def.probes.slice(0, level).map((p) => p.label),
      ...(level < def.probes.length && stopped !== undefined && { stoppedAt: def.probes[level].label }),
      opened: mine.length,
      ...(startAt && { startAt }),
    }
  })
  return { sections, opened }
}

const VERDICT_TEXT: Record<Verdict, string> = {
  known: 'Biliyorsun',
  partial: 'Yarısı tamam',
  start: 'Buradan başla',
  skipped: 'Atlandı',
  locked: 'Sorulmadı',
}

export const verdictText = (v: Verdict) => VERDICT_TEXT[v]

/** The test's report: a topic per section that was asked, and the probes' own topics. */
export function placementReport(
  played: { probe: Probe; summary: SessionSummary }[],
  results: Results,
  leftOut: SectionId[] = [],
): SessionSummary {
  const summaries = played.map((p) => p.summary).filter((s) => s.total > 0)
  const placement = placementResults(results, leftOut)
  const accuracy = summaries.length ? summaries.reduce((a, s) => a + s.accuracy, 0) / summaries.length : 0
  const sectionTopics: CategoryStat[] = placement.sections
    .filter((s) => s.verdict !== 'locked' && s.verdict !== 'skipped')
    .map((s) => {
      const mine = played.filter((p) => p.probe.section === s.id && p.summary.total > 0)
      const shown = mine.reduce((n, p) => n + p.summary.total, 0)
      const firstTry = mine.reduce((n, p) => n + p.summary.firstTry, 0)
      const acc = mine.length ? mine.reduce((n, p) => n + p.summary.accuracy, 0) / mine.length : 0
      return { id: `section-${s.id}`, label: s.title, shown, firstTry, accuracy: acc }
    })
  const known = placement.sections.filter((s) => s.verdict === 'known').map((s) => s.title)
  const message = !placement.opened.length
    ? "En iyisi Başlangıç'tan başlamak: ilk dersler hızlı geçer, temeli sağlam kurarsın."
    : known.length
      ? `${known.join(', ')} konusunu biliyorsun. ${placement.opened.length} ders açıldı; yıldızlarını oynayarak toplarsın.`
      : `${placement.opened.length} ders açıldı. Haritada "⤳" işaretli dersler bildiklerin; istersen yine oynayabilirsin.`
  return {
    failed: false,
    total: summaries.reduce((n, s) => n + s.total, 0),
    firstTry: summaries.reduce((n, s) => n + s.firstTry, 0),
    accuracy,
    avgReactionMs: avg(summaries.flatMap((s) => (s.avgReactionMs === null ? [] : [s.avgReactionMs]))),
    totalMistakes: summaries.reduce((n, s) => n + s.totalMistakes, 0),
    // A test, not a lesson: no stars.
    stars: 0,
    // The probes' notes repeat from one probe to the next: the topics say it better.
    perNote: [],
    perCategory: [...sectionTopics, ...mergedTopics(summaries)],
    weakest: [],
    message,
    placement,
  }
}

/** The test as a lesson for the lesson player (its probes are picked while it is played). */
export function placementLesson(): NoteLesson {
  return {
    id: PLACEMENT_LESSON_ID,
    kind: 'placement',
    title: 'Yerleştirme Sınavı',
    description: 'Bildiklerini göster, haritada oradan başla',
    clef: 'treble',
    notes: [],
    length: 0,
    keyboard: { low: 60, high: 72 },
  }
}

/** Where the map should take the learner after the test: the first open lesson not yet played or placed. */
export function startLesson(bestStars: (id: string) => number, placed: Record<string, number>): string | undefined {
  const open = openStars(bestStars, placed)
  return UNITS.flatMap((u) => u.lessons).find(
    (l) => l.kind !== 'boss' && !placed[l.id] && bestStars(l.id) === 0 && isUnlocked(l.id, open),
  )?.id
}
