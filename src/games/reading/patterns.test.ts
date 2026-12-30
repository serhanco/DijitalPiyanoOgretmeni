import { describe, expect, it } from 'vitest'
import { chordTones } from '../../music/chords'
import { LETTER_SEMITONES, pitchClass } from '../../music/notes'
import { parseScore, type ScoreNote } from '../etudes/score'
import {
  CADENCE_PHRASES,
  type Cadence,
  cadenceOf,
  chordsOf,
  degreeOf,
  keyText,
  MAJOR_KEYS,
  MINOR_KEYS,
  numeralChord,
  numeralOf,
  parseKey,
  PROGRESSIONS,
  relativeKey,
  signature,
  signatureText,
} from './harmony'
import { classifyBar, LEFT_HAND_PATTERNS, type PatternId, PATTERNS, writeFigure } from './patterns'
import { letterSymbol, readChord } from './read'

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

describe('harmony', () => {
  it('reads keys and their signatures', () => {
    expect(signature(parseKey('G'))).toBe(1)
    expect(signature(parseKey('Eb'))).toBe(-3)
    expect(signature(parseKey('F#m'))).toBe(3)
    expect(signature(parseKey('C'))).toBe(0)
    expect(signatureText(2)).toBe('2 diyez: Fa#, Do#')
    expect(signatureText(-3)).toBe('3 bemol: Si♭, Mi♭, La♭')
    expect(keyText(parseKey('Bbm'))).toBe('Si♭ Minör')
    expect(relativeKey(parseKey('Eb'))).toEqual(parseKey('Cm'))
    for (const [i, m] of MAJOR_KEYS.entries())
      expect(signature({ tonic: MINOR_KEYS[i], minor: true })).toBe(signature({ tonic: m, minor: false }))
  })

  it('names the chords of the degrees, and the degree of a chord', () => {
    const g = parseKey('G')
    expect(letterSymbol(numeralChord(g, 'V7'))).toBe('D7')
    expect(letterSymbol(numeralChord(g, 'ii'))).toBe('Am')
    expect(letterSymbol(numeralChord(g, 'viiø7'))).toBe('F♯ø7')
    const a = parseKey('Am')
    expect(letterSymbol(numeralChord(a, 'V'))).toBe('E')
    expect(letterSymbol(numeralChord(a, 'VII'))).toBe('G')
    expect(letterSymbol(numeralChord(a, 'vii°7'))).toBe('G♯°7')
    expect(numeralOf(numeralChord(a, 'VI'), a)).toBe('VI')
    expect(numeralOf({ root: { letter: 'd', acc: 0 }, quality: 'dom7' }, parseKey('C'))).toBeNull()
    expect(degreeOf('IVmaj7')).toBe(3)
    expect(degreeOf('vii°7')).toBe(6)
    expect(degreeOf('I7')).toBe(0)
  })

  it('every progression and cadence phrase is spelled in every key, and the cadences are told apart', () => {
    for (const p of PROGRESSIONS)
      for (const tonic of p.minor ? MINOR_KEYS : MAJOR_KEYS)
        for (const c of chordsOf({ tonic, minor: !!p.minor }, p.numerals)) expect(c.root.letter).toBeTruthy()
    for (const [cadence, phrases] of Object.entries(CADENCE_PHRASES))
      for (const phrase of [...phrases.major, ...phrases.minor]) expect(cadenceOf(phrase)).toBe(cadence as Cadence)
  })
})

/** The notes a bar's chord is read from: the left hand of a left-hand pattern, all notes but a pedal's bass. */
function chordNotes(score: ReturnType<typeof parseScore>, bar: number, pattern: PatternId): ScoreNote[] {
  const staves = LEFT_HAND_PATTERNS.includes(pattern) ? [1] : [0, 1]
  const notes = staves.flatMap((s) =>
    score.staves[s].lanes.flatMap((l) => (l[bar] ?? []).flatMap((e) => (e.kind === 'notes' ? e.notes : []))),
  )
  if (pattern !== 'pedal') return notes
  const low = Math.min(...notes.map((n) => n.midi))
  return notes.filter((n) => n.midi !== low)
}

/** Patterns whose bass takes the chord's fifth too. */
const ALTERNATE_BASS: PatternId[] = ['umpa', 'ragtime', 'pedal']

describe('accompaniment patterns', () => {
  const triads = (key: string) => {
    const k = parseKey(key)
    return { k, chords: chordsOf(k, k.minor ? ['i', 'iv', 'V', 'i'] : ['I', 'vi', 'IV', 'V']) }
  }
  const patterns = Object.keys(PATTERNS) as PatternId[]

  it('writes every pattern in every key, and reads its chords and its pattern back', () => {
    for (const pattern of patterns)
      for (const key of ['C', 'G', 'D', 'A', 'E', 'F', 'Bb', 'Eb', 'Ab', 'Am', 'Em', 'Dm', 'Gm', 'Cm', 'Bm'])
        for (const melody of [false, true]) {
          const { k, chords } = triads(key)
          const fig = writeFigure({ key: k, chords, pattern, melody }, seeded(key.length * 7 + (melody ? 1 : 0)))
          const score = parseScore(fig.source)
          const where = `${pattern} in ${key}${melody ? ' with a tune' : ''}`
          chords.forEach((c, bar) => {
            const read = readChord(chordNotes(score, bar, pattern))
            expect(read, `${where}, bar ${bar + 1}`).not.toBeNull()
            expect(`${read!.root.letter}${read!.root.acc}${read!.quality}`, `${where}, bar ${bar + 1}`).toBe(
              `${c.root.letter}${c.root.acc}${c.quality}`,
            )
            // Um-pa and ragtime basses also take the fifth, below the root: the first beat's bass names the chord.
            if (!ALTERNATE_BASS.includes(pattern)) expect(read!.inversion, `${where}, bar ${bar + 1}`).toBe(c.inversion)
            expect(classifyBar(score, bar), `${where}, bar ${bar + 1}`).toBe(pattern)
          })
          expect(fig.staves).toEqual(
            melody && LEFT_HAND_PATTERNS.includes(pattern)
              ? [0, 1]
              : LEFT_HAND_PATTERNS.includes(pattern)
                ? [1]
                : [0, 1],
          )
        }
  })

  it('writes sevenths in the patterns that hold four notes', () => {
    const k = parseKey('C')
    const chords = chordsOf(k, ['ii7', 'V7', 'Imaj7', 'vi7'])
    for (const pattern of ['block', 'repeated', 'umpa', 'waltz', 'ragtime', 'bach'] as PatternId[]) {
      const score = parseScore(writeFigure({ key: k, chords, pattern }, seeded(3)).source)
      chords.forEach((c, bar) => {
        const read = readChord(chordNotes(score, bar, pattern))
        const name = (x: typeof c) =>
          ALTERNATE_BASS.includes(pattern) ? letterSymbol({ ...x, inversion: 0 }) : letterSymbol(x)
        expect(read && name(read), `${pattern} bar ${bar + 1}`).toBe(letterSymbol(c))
      })
    }
    expect(() => writeFigure({ key: k, chords, pattern: 'alberti' })).toThrow()
  })

  it('puts chord tones on the strong beats of a tune, passing notes only between them', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const { k, chords } = triads(seed % 2 ? 'G' : 'Dm')
      const pattern = LEFT_HAND_PATTERNS[seed % LEFT_HAND_PATTERNS.length]
      const score = parseScore(writeFigure({ key: k, chords, pattern, melody: true }, seeded(seed)).source)
      chords.forEach((c, bar) => {
        const pcs = chordTones(c.root, c.quality, 4).map((t) => pitchClass(LETTER_SEMITONES[t.letter] + t.acc))
        const start = score.bars[bar].beat
        for (const e of score.staves[0].lanes[0][bar])
          if (e.kind === 'notes' && (e.beat === start || e.beat === start + 2))
            expect(pcs, `seed ${seed} bar ${bar + 1}`).toContain(pitchClass(e.notes[0].midi))
      })
    }
  })

  it('leaves the hidden bars empty and holds a pedal over the bars', () => {
    const { k, chords } = triads('F')
    const score = parseScore(writeFigure({ key: k, chords, pattern: 'waltz', hidden: [2] }).source)
    expect(score.staves.every((s) => s.lanes.every((l) => l[2].every((e) => e.kind !== 'notes')))).toBe(true)
    const pedal = writeFigure({ key: k, chords: chordsOf(k, ['I', 'IV', 'V7', 'I']), pattern: 'pedal' })
    expect(pedal.pedal?.letter).toBe('f')
    const p = parseScore(pedal.source)
    const bass = p.staves[1].lanes[0].map((bar) => bar.find((e) => e.kind === 'notes')!.notes[0])
    expect(new Set(bass.map((n) => n.head)).size).toBe(1)
  })
})
