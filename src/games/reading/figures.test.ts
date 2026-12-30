import { describe, expect, it } from 'vitest'
import { parseScore, type ParsedScore, type ScoreNote } from '../etudes/score'
import type { ChoiceQuestion, Illustration } from '../theory/quiz'
import { figureQuestions } from './figures'
import { CADENCES, cadenceOf, degreeOf, keyText, numeralChord, numeralOf, parseKey, signature } from './harmony'
import { classifyBar, PATTERNS, type PatternId } from './patterns'
import { noteName, readChord, readName } from './read'
import type { FigureAsk, FigureStep } from './spec'

function seeded(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

type ScoreArt = Extract<Illustration, { kind: 'score' }>

function barNotes(score: ParsedScore, bar: number, staves = [0, 1]): ScoreNote[] {
  return staves.flatMap((s) =>
    score.staves[s].lanes.flatMap((l) => (l[bar] ?? []).flatMap((e) => (e.kind === 'notes' ? e.notes : []))),
  )
}
const same = (a: { root: { letter: string; acc: number }; quality: string } | null, b: typeof a) =>
  !!a && !!b && a.root.letter === b.root.letter && a.root.acc === b.root.acc && a.quality === b.quality

/** The chord a bar's notes make, as the question reads it: the left hand under a tune, the right hand over a pedal. */
function readBar(score: ParsedScore, bar: number, pattern: PatternId, staves: number[]) {
  const left = ['umpa', 'waltz', 'ragtime', 'alberti', 'broken', 'open'].includes(pattern)
  return readChord(barNotes(score, bar, pattern === 'pedal' ? [0] : left ? [1] : staves))
}

/** Every answer key of a figure question checked against the notes written. */
function check(q: ChoiceQuestion, where: string) {
  const art = q.art as ScoreArt
  expect(art.kind, where).toBe('score')
  const score = parseScore(art.source!)
  const m = q.read!
  const key = parseKey(m.key!)
  const right = q.options[q.answer]
  expect(new Set(q.options).size, `${where}: options differ`).toBe(q.options.length)
  expect(score.staves.length).toBe(2)
  expect(art.source!.key).toBe(m.key)
  switch (m.ask) {
    case 'pattern':
      expect(right, where).toBe(PATTERNS[m.pattern!].label)
      for (let b = 0; b < score.bars.length; b++) expect(classifyBar(score, b), `${where} bar ${b + 1}`).toBe(m.pattern)
      break
    case 'name': {
      const read = readBar(score, art.mark!.bar, m.pattern!, [0, 1])
      expect(same(read, m.chord!), where).toBe(true)
      expect(right, where).toBe(readName(m.chord!))
      break
    }
    case 'degree': {
      const read = readBar(score, 0, m.pattern!, [0, 1])
      expect(same(read, m.chord!), where).toBe(true)
      expect(numeralOf(read!, key), where).toBe(right)
      break
    }
    case 'key': {
      expect(right, where).toBe(keyText(key))
      expect(signature(key)).toBe(signature(parseKey(art.source!.key)))
      const last = readBar(score, score.bars.length - 1, m.pattern!, [0, 1])
      expect(same(last, numeralChord(key, key.minor ? 'i' : 'I')), `${where}: ends on the tonic`).toBe(true)
      break
    }
    case 'progression':
    case 'cadence':
    case 'find':
      m.numerals!.forEach((n, b) => {
        const read = readBar(score, b, m.pattern!, [0, 1])
        expect(read, `${where} bar ${b + 1}`).not.toBeNull()
        expect(degreeOf(numeralOf(read!, key) ?? '?'), `${where} bar ${b + 1}`).toBe(degreeOf(n))
      })
      if (m.ask === 'cadence') expect(right, where).toBe(CADENCES[cadenceOf(m.numerals!)!].label)
      if (m.ask === 'find') {
        const bar = Number(right.split('.')[0]) - 1
        expect(same(readBar(score, bar, m.pattern!, [0, 1]), m.chord!), where).toBe(true)
        const holds = m.numerals!.map((_, b) => same(readBar(score, b, m.pattern!, [0, 1]), m.chord!))
        expect(holds.filter(Boolean).length, `${where}: one bar only`).toBe(1)
      }
      break
    case 'missing': {
      const hidden = Number(Object.keys(art.labels!)[0])
      expect(barNotes(score, hidden).length, where).toBe(0)
      expect(same(m.chord!, numeralChord(key, m.numerals![hidden])), where).toBe(true)
      expect(right, where).toBe(readName(m.chord!))
      m.numerals!.forEach((n, b) => {
        if (b === hidden) return
        const read = readBar(score, b, m.pattern!, [0, 1])
        expect(degreeOf(numeralOf(read!, key) ?? '?'), `${where} bar ${b + 1}`).toBe(degreeOf(n))
      })
      break
    }
    case 'pedal': {
      const lows = Array.from({ length: score.bars.length }, (_, b) =>
        barNotes(score, b, [1]).reduce((x, n) => (n.midi < x.midi ? n : x)),
      )
      expect(new Set(lows.map((n) => n.midi)).size, where).toBe(1)
      expect(right, where).toBe(noteName(lows[0]))
      break
    }
    default:
      throw new Error(`unexpected ask ${m.ask}`)
  }
}

describe('figure questions', () => {
  const asks: FigureAsk[] = ['pattern', 'name', 'degree', 'key', 'progression', 'cadence', 'missing', 'find', 'pedal']
  const steps: FigureStep[] = [
    {
      ask: asks,
      patterns: ['block', 'repeated', 'umpa', 'waltz', 'ragtime', 'alberti', 'broken', 'open', 'bach', 'pedal'],
      keys: ['C', 'G', 'D', 'A', 'E', 'F', 'Bb', 'Eb', 'Ab', 'Am', 'Em', 'Bm', 'Dm', 'Gm', 'Cm'],
      melody: 'some',
      count: 36,
    },
    {
      ask: ['degree', 'missing', 'progression'],
      patterns: ['block', 'umpa', 'alberti'],
      keys: ['G', 'F', 'Am'],
      sevenths: true,
      progressions: ['two-five-one', 'circle', 'blues', 'pachelbel', 'andalusian', 'minor-pop'],
      count: 18,
      options: 4,
    },
  ]

  it('checks every answer against the notes written, in every key', () => {
    for (const [i, s] of steps.entries())
      for (let seed = 1; seed <= 12; seed++) {
        const qs = figureQuestions(s, seeded(seed * 31 + i))
        expect(qs).toHaveLength(s.count)
        qs.forEach((q, n) =>
          check(q, `step ${i + 1}, seed ${seed}, question ${n + 1} (${q.read?.ask} ${q.read?.pattern})`),
        )
      }
  })

  it('offers lookalike patterns, the relative key and the degree next door as the tempting wrong answers', () => {
    const qs = figureQuestions(
      { ask: ['pattern', 'key', 'degree'], patterns: ['waltz'], keys: ['G'], count: 3 },
      seeded(5),
    )
    expect(qs[0].options).toContain(PATTERNS.umpa.label)
    expect(qs[1].options[1]).toBe('Mi Minör')
    expect(qs[1].read?.traps?.[1]).toBe('relative')
    expect(Object.values(qs[2].read?.traps ?? {})).toContain('degree')
  })

  it('tells a tune’s passing notes apart in the explanation', () => {
    let seen = false
    for (let seed = 1; seed <= 30 && !seen; seed++) {
      const [q] = figureQuestions(
        { ask: ['name'], patterns: ['alberti'], keys: ['C'], melody: true, count: 1 },
        seeded(seed),
      )
      expect(q.prompt).toContain('Ezgiye rağmen')
      seen = q.explain.includes('geçip giden notalar')
    }
    expect(seen).toBe(true)
  })
})
