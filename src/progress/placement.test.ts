import { describe, expect, it } from 'vitest'
import { isUnlocked, openStars, UNITS } from './curriculum'
import {
  nextProbe,
  placedLessons,
  placementReport,
  placementResults,
  probesOf,
  type ProbeResult,
  type Results,
  SECTIONS,
} from './placement'
import type { SessionSummary } from '../games/noteHunter/summary'

const good: ProbeResult = { accuracy: 0.95, failed: false }
const weak: ProbeResult = { accuracy: 0.6, failed: false }

/** Plays the test: each probe asked gets the answer `answer` gives for its id. */
function run(answer: (id: string) => ProbeResult, leftOut: Parameters<typeof nextProbe>[1] = []) {
  const results: Results = {}
  const asked: string[] = []
  for (let p = nextProbe(results, leftOut); p; p = nextProbe(results, leftOut)) {
    asked.push(p.lesson.id)
    results[p.lesson.id] = answer(p.lesson.id)
    if (asked.length > 50) throw new Error('the test does not end')
  }
  return { results, asked }
}

describe('placement probes', () => {
  it('are built from lessons of their unit, shortened', () => {
    for (const def of SECTIONS) {
      const probes = probesOf(def)
      expect(probes).toHaveLength(def.probes.length)
      for (const p of probes) {
        expect(p.lesson.id).toMatch(/^placement-/)
        expect(p.lesson.kind).not.toBe('boss')
      }
    }
    const treble = probesOf(SECTIONS.find((s) => s.id === 'treble')!)
    expect(treble[0].lesson.length).toBe(10)
    const rhythm = probesOf(SECTIONS.find((s) => s.id === 'rhythm')!)
    expect(rhythm[0].lesson.rhythm?.bars).toBe(2)
  })

  it('ask every section in order when everything is known', () => {
    const { results, asked } = run(() => good)
    expect(asked[0]).toBe('placement-basics-1')
    expect(asked).toHaveLength(SECTIONS.reduce((n, s) => n + s.probes.length, 0))
    // Every non-boss lesson of the tested units up to each last probe is opened.
    const opened = placedLessons(results)
    expect(opened).toContain('treble-train-2')
    expect(opened).toContain('chord-bar-2')
    expect(opened.some((id) => id.startsWith('boss-'))).toBe(false)
  })

  it('stop when Başlangıç is missed', () => {
    const { results, asked } = run(() => weak)
    expect(asked).toEqual(['placement-basics-1'])
    expect(placedLessons(results)).toEqual([])
    expect(placementResults(results).sections.find((s) => s.id === 'basics')!.verdict).toBe('start')
  })

  it('end a section at its first miss and skip what needs it', () => {
    // Bass missed at its first probe: the two-hand section is never asked.
    const { results, asked } = run((id) => (id.startsWith('placement-bass') ? weak : good))
    expect(asked).toContain('placement-bass-1')
    expect(asked).not.toContain('placement-bass-2')
    expect(asked.some((id) => id.startsWith('placement-hands'))).toBe(false)
    const sections = placementResults(results).sections
    expect(sections.find((s) => s.id === 'bass')!.verdict).toBe('start')
    expect(sections.find((s) => s.id === 'hands')!.verdict).toBe('locked')
    expect(sections.find((s) => s.id === 'treble')!.verdict).toBe('known')
  })

  it('open a unit halfway when only the first probe passes', () => {
    const { results } = run((id) => (id === 'placement-treble-2' ? weak : good))
    const opened = placedLessons(results)
    expect(opened).toContain('treble-bird-1')
    expect(opened).not.toContain('treble-3')
    const treble = placementResults(results).sections.find((s) => s.id === 'treble')!
    expect(treble.verdict).toBe('partial')
    expect(treble.startAt).toBe('treble-3')
    expect(treble.stoppedAt).toBe('Ek çizgilere kadar')
  })

  it('count a probe out of hearts as missed, and a skip as stopping the section', () => {
    const { results } = run((id) =>
      id === 'placement-scales-1' ? { accuracy: 0.9, failed: true } : id === 'placement-chords-1' ? 'skip' : good,
    )
    const sections = placementResults(results).sections
    expect(sections.find((s) => s.id === 'scales')!.verdict).toBe('start')
    expect(sections.find((s) => s.id === 'chords')!.verdict).toBe('skipped')
  })

  it('leave out the ear when asked', () => {
    const { asked, results } = run(() => good, ['ear'])
    expect(asked.some((id) => id.startsWith('placement-ear'))).toBe(false)
    expect(placementResults(results, ['ear']).sections.find((s) => s.id === 'ear')!.verdict).toBe('skipped')
  })
})

describe('placed lessons and the unlock rules', () => {
  it('open the next lesson and the units after Başlangıç, without stars', () => {
    const { results } = run((id) => (id === 'placement-basics-1' || id === 'placement-treble-1' ? good : weak))
    const placed = Object.fromEntries(placedLessons(results).map((id) => [id, 1]))
    const none = () => 0
    const open = openStars(none, placed)
    expect(isUnlocked('treble-1', none)).toBe(false)
    expect(isUnlocked('treble-1', open)).toBe(true)
    expect(isUnlocked('treble-3', open)).toBe(true)
    expect(isUnlocked('treble-balloon-1', open)).toBe(false)
    // The rhythm unit opens (Başlangıç is passed) at its first lesson only.
    const rhythm = UNITS.find((u) => u.id === 'rhythm')!
    expect(isUnlocked(rhythm.lessons[0].id, open)).toBe(true)
    expect(isUnlocked(rhythm.lessons[1].id, open)).toBe(false)
  })

  it('open the first key unit when the chords are all known', () => {
    const { results } = run(() => good)
    const open = openStars(() => 0, Object.fromEntries(placedLessons(results).map((id) => [id, 1])))
    expect(isUnlocked('key-c-intro', open)).toBe(true)
    expect(isUnlocked('key-g-intro', open)).toBe(false)
  })
})

describe('placement report', () => {
  const summary = (accuracy: number): SessionSummary => ({
    failed: false,
    total: 10,
    firstTry: Math.round(accuracy * 10),
    accuracy,
    avgReactionMs: 900,
    totalMistakes: 0,
    stars: 3,
    perNote: [],
    perCategory: [],
    weakest: [],
    message: '',
  })

  it('gives no stars and a topic per section asked', () => {
    const results: Results = {}
    const played = []
    for (let p = nextProbe(results); p && played.length < 3; p = nextProbe(results)) {
      results[p.lesson.id] = good
      played.push({ probe: p, summary: summary(0.95) })
    }
    const r = placementReport(played, results)
    expect(r.stars).toBe(0)
    expect(r.perCategory.map((c) => c.label)).toContain('Klavye ve ilk oktav')
    expect(r.placement!.opened.length).toBeGreaterThan(10)
    expect(r.message).toMatch(/ders açıldı/)
  })

  it('suggests Başlangıç when nothing opened', () => {
    const r = placementReport([], {})
    expect(r.placement!.opened).toEqual([])
    expect(r.message).toMatch(/Başlangıç/)
  })
})
