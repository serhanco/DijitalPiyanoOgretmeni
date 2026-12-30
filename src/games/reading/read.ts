// Akor Okuma Atölyesi: reading a chord from its written notes. Chords are
// named the way readers say them (Turkish names, letter symbols "C/E", the
// short solfège symbols "Sol7/Si"), and any set of spelled notes is read
// back into a chord by stacking thirds on the letters, as a reader does:
// the root is the note the others sit a third, fifth and seventh above, the
// lowest note gives the inversion. Pure.

import {
  type ChordQuality,
  chordName,
  chordTones,
  invert,
  type Inversion,
  QUALITY_SUFFIX,
  toneSteps,
} from '../../music/chords'
import { LETTER_SEMITONES, LETTERS, type Letter, pitchClass } from '../../music/notes'
import { type Accidental, type SpelledNote, type Tonic, tonicName } from '../../music/scales'

/** A chord as read: its root, kind and inversion. */
export interface ReadChord {
  root: Tonic
  quality: ChordQuality
  inversion: Inversion
}

export interface ChordReading extends ReadChord {
  /** The lowest note. */
  bass: SpelledNote
  /** A seventh chord written without its fifth (Sol-Si-Fa), as real music often does. */
  noFifth: boolean
}

const accSign = (acc: number, flat = '♭', sharp = '♯') => (acc > 0 ? sharp.repeat(acc) : flat.repeat(-acc))

/** "C", "F♯", "B♭". */
export const letterName = (t: Tonic) => `${t.letter.toUpperCase()}${accSign(t.acc)}`

/** A note's name without its octave: "Do", "Fa♯", "Si♭". */
export const noteName = (n: Pick<SpelledNote, 'letter' | 'acc'>) => tonicName({ letter: n.letter, acc: n.acc })

const tonicOf = (n: Pick<SpelledNote, 'letter' | 'acc'>): Tonic => ({ letter: n.letter, acc: n.acc })
const sameName = (a: Pick<SpelledNote, 'letter' | 'acc'>, b: Pick<SpelledNote, 'letter' | 'acc'>) =>
  a.letter === b.letter && a.acc === b.acc

/** The chord tone in the bass of an inversion: root, third, fifth or seventh. */
export function bassTone(c: ReadChord): Tonic {
  return tonicOf(invert(chordTones(c.root, c.quality, 4), c.inversion)[0])
}

/** "Do Majör", "Sol7", "Si Eksik 7". */
export const readName = (c: Pick<ReadChord, 'root' | 'quality'>) => chordName(c.root, c.quality)

/** Letter symbol, with the bass after a slash for an inversion: "C", "Am", "G7/B", "F♯m", "B♭", "C/E". */
export function letterSymbol(c: ReadChord): string {
  const head = `${letterName(c.root)}${QUALITY_SUFFIX[c.quality]}`
  return c.inversion ? `${head}/${letterName(bassTone(c))}` : head
}

/** Short solfège symbol, with the bass after a slash: "Do", "Lam", "Fa/Do", "Sol7/Si", "Rem7/Do". */
export function slashName(c: ReadChord): string {
  const head = `${tonicName(c.root)}${QUALITY_SUFFIX[c.quality]}`
  return c.inversion ? `${head}/${tonicName(bassTone(c))}` : head
}

const SUFFIXES = Object.entries(QUALITY_SUFFIX)
  .map(([q, s]) => [s, q as ChordQuality] as const)
  // Longest first: "m7" before "m", "°7" before "°".
  .sort((a, b) => b[0].length - a[0].length)

const parseTonicText = (text: string): Tonic => {
  const m = /^([A-G])(♯|#|♭|b)?$/.exec(text)
  if (!m) throw new Error(`Bad note: ${text}`)
  const acc = (m[2] === '♯' || m[2] === '#' ? 1 : m[2] === '♭' || m[2] === 'b' ? -1 : 0) as Accidental
  return { letter: m[1].toLowerCase() as Letter, acc }
}

/**
 * A symbol read back: "C", "Am", "F#m", "Bb", "B°", "G7/B", "Dm7/C", "C#°7/G". The bass must be a
 * chord tone; it gives the inversion.
 */
export function parseSymbol(symbol: string): ReadChord {
  const [head, bassText] = symbol.split('/')
  const m = /^([A-G](?:♯|#|♭|b)?)(.*)$/.exec(head)
  if (!m) throw new Error(`Bad chord symbol: ${symbol}`)
  const root = parseTonicText(m[1])
  const quality = SUFFIXES.find(([s]) => s === m[2])?.[1]
  if (!quality) throw new Error(`Unknown chord kind in ${symbol}`)
  if (!bassText) return { root, quality, inversion: 0 }
  const bass = parseTonicText(bassText)
  const tones = chordTones(root, quality, 4)
  const inversion = tones.findIndex((t) => sameName(t, bass))
  if (inversion < 0) throw new Error(`${symbol}: the bass is not a note of the chord`)
  return { root, quality, inversion: inversion as Inversion }
}

/** Triads and sevenths by the semitones of their third, fifth and seventh above the root (null = absent). */
const BY_INTERVALS: [number, number | null, number | null, ChordQuality][] = [
  [4, 7, null, 'major'],
  [3, 7, null, 'minor'],
  [3, 6, null, 'dim'],
  [4, 7, 10, 'dom7'],
  [4, 7, 11, 'maj7'],
  [3, 7, 10, 'min7'],
  [3, 6, 9, 'dim7'],
  [3, 6, 10, 'hdim7'],
  [4, 8, null, 'aug'],
  // Sevenths without their fifth: the third and the seventh say enough.
  [4, null, 10, 'dom7'],
  [4, null, 11, 'maj7'],
  [3, null, 10, 'min7'],
]

/** Renkli akorlar that thirds do not stack into (and the sixths, which stack into a seventh's inversion). */
const SHAPED: ChordQuality[] = ['sus4', 'sus2', 'add9', 'dom9', 'maj9', 'min9', 'power', 'maj6', 'min6']

/** The chord `names` make with `r` as the root, matched by the letters and semitones above it. */
function shapeOn(names: SpelledNote[], r: SpelledNote, kinds: ChordQuality[]): ChordQuality | null {
  const rel = names.map((n) => [
    (pitchClass(LETTER_SEMITONES[n.letter] + n.acc) - pitchClass(LETTER_SEMITONES[r.letter] + r.acc) + 12) % 12,
    (LETTERS.indexOf(n.letter) - LETTERS.indexOf(r.letter) + 7) % 7,
  ])
  return (
    kinds.find((q) => {
      const want = toneSteps(q).map(([semis, steps]) => [semis % 12, steps % 7])
      return want.length === rel.length && want.every(([a, b]) => rel.some(([x, y]) => x === a && y === b))
    }) ?? null
  )
}

export interface ReadOptions {
  /**
   * Read four notes like Do-Mi-Sol-La over their lowest note as a sixth chord (Do6), not as the
   * inversion of a seventh (Lam7/Do): what a reader of the renkli akorlar does.
   */
  sixths?: boolean
}

/**
 * The chord some written notes make (any octaves, doubled notes allowed), read by their letters: null
 * when they are not a chord the app knows (a note outside the chord, a missing third). Thirds are stacked
 * first, as a reader does; the colourful shapes without a third stack (sus, add9, ninths, the power chord)
 * are read over the lowest note when they can be, the convention for them.
 */
export function readChord(notes: SpelledNote[], { sixths = false }: ReadOptions = {}): ChordReading | null {
  if (!notes.length) return null
  const names: SpelledNote[] = []
  for (const n of notes) if (!names.some((x) => sameName(x, n))) names.push(n)
  const bass = notes.reduce((low, n) => (n.midi < low.midi ? n : low))
  const colour = (r: SpelledNote, kinds: ChordQuality[]): ChordReading | null => {
    const quality = shapeOn(names, r, kinds)
    if (!quality) return null
    const at = toneSteps(quality).findIndex(
      ([, steps]) => steps % 7 === (LETTERS.indexOf(bass.letter) - LETTERS.indexOf(r.letter) + 7) % 7,
    )
    if (at < 0 || at > 3) return null
    return { root: tonicOf(r), quality, inversion: at as Inversion, bass, noFifth: false }
  }
  if (names.length < 2) return null
  if (sixths) {
    const six = colour(
      names.find((n) => sameName(n, bass))!,
      ['maj6', 'min6'],
    )
    if (six) return six
  }
  if (names.length < 3)
    return colour(
      names.find((n) => sameName(n, bass))!,
      ['power'],
    )
  for (const r of names) {
    const steps = names.map((n) => (LETTERS.indexOf(n.letter) - LETTERS.indexOf(r.letter) + 7) % 7)
    // Thirds only, and no letter twice (Do and Do♯ cannot both be in a chord).
    if (steps.some((s) => s % 2 === 1) || new Set(steps).size !== steps.length) continue
    const semis = (step: number) => {
      const i = steps.indexOf(step)
      if (i < 0) return null
      const n = names[i]
      return (pitchClass(LETTER_SEMITONES[n.letter] + n.acc) - pitchClass(LETTER_SEMITONES[r.letter] + r.acc) + 12) % 12
    }
    const [third, fifth, seventh] = [semis(2), semis(4), semis(6)]
    const hit = BY_INTERVALS.find(([t, f, s]) => t === third && f === fifth && s === seventh)
    if (!hit) continue
    const bassStep = (LETTERS.indexOf(bass.letter) - LETTERS.indexOf(r.letter) + 7) % 7
    return {
      root: tonicOf(r),
      quality: hit[3],
      inversion: (bassStep / 2) as Inversion,
      bass,
      noFifth: fifth === null,
    }
  }
  // No stack of thirds: the colourful shapes, over the lowest note first.
  const roots = [names.find((n) => sameName(n, bass))!, ...names.filter((n) => !sameName(n, bass))]
  for (const r of roots) {
    const found = colour(r, SHAPED)
    if (found) return found
  }
  return null
}

/** True when two readings are the same chord in the same inversion. */
export const sameChord = (a: ReadChord, b: ReadChord) =>
  sameName(a.root, b.root) && a.quality === b.quality && a.inversion === b.inversion
