// Akor Okuma Atölyesi: reading a chord from its written notes. Chords are
// named the way readers say them (Turkish names, letter symbols "C/E", the
// short solfège symbols "Sol7/Si"), and any set of spelled notes is read
// back into a chord by stacking thirds on the letters, as a reader does:
// the root is the note the others sit a third, fifth and seventh above, the
// lowest note gives the inversion. Pure.

import { type ChordQuality, chordName, chordTones, invert, type Inversion, QUALITY_SUFFIX } from '../../music/chords'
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
  // Sevenths without their fifth: the third and the seventh say enough.
  [4, null, 10, 'dom7'],
  [4, null, 11, 'maj7'],
  [3, null, 10, 'min7'],
]

/**
 * The chord some written notes make (any octaves, doubled notes allowed), read by their letters: null
 * when they are not a triad or a seventh chord (two notes, a note outside the chord, a missing third).
 */
export function readChord(notes: SpelledNote[]): ChordReading | null {
  if (!notes.length) return null
  const names: SpelledNote[] = []
  for (const n of notes) if (!names.some((x) => sameName(x, n))) names.push(n)
  if (names.length < 3) return null
  const bass = notes.reduce((low, n) => (n.midi < low.midi ? n : low))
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
  return null
}

/** True when two readings are the same chord in the same inversion. */
export const sameChord = (a: ReadChord, b: ReadChord) =>
  sameName(a.root, b.root) && a.quality === b.quality && a.inversion === b.inversion
