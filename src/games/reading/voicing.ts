// Where a chord is written for reading: on the treble staff, the bass staff
// or both (the left hand's bass under the right hand's chord), in an octave
// that reads well (at most one ledger line off the staff), as a block or
// broken into an arpeggio of a given shape. Every voicing keeps the chord it
// was built from, so the answer key can be checked against the notes. Pure.

import { chordTones, invert, type Inversion } from '../../music/chords'
import { LETTER_SEMITONES, type Letter } from '../../music/notes'
import type { Accidental, SpelledNote } from '../../music/scales'
import type { ReadChord } from './read'

export type ReadStaff = 'treble' | 'bass' | 'grand'

export const READ_STAFF_NAMES: Record<ReadStaff, string> = {
  treble: 'sol anahtarı',
  bass: 'fa anahtarı',
  grand: 'iki porte',
}

/** A written note; on the grand staff, `staff` 1 is the lower (bass) staff. */
export interface ArtNote extends SpelledNote {
  staff?: 0 | 1
}

/** Ways to break a chord. */
export type ArpShape = 'up' | 'down' | 'wave' | 'leap' | 'open' | 'two' | 'split'

export const SHAPE_LABELS: Record<ArpShape, string> = {
  up: 'Yukarı',
  down: 'Aşağı',
  wave: 'Önce yukarı, sonra aşağı',
  leap: 'Atlayarak',
  open: 'Geniş (1-5-8)',
  two: 'İki oktav',
  split: 'İki ele bölünmüş',
}

export interface Voicing {
  chord: ReadChord
  staff: ReadStaff
  /** Block chords low to high; broken ones in the order they are played. */
  notes: ArtNote[]
  broken: boolean
  shape?: ArpShape
}

/** Lowest and highest note written at most one ledger line off each staff. */
export const STAFF_RANGE: Record<'treble' | 'bass', [number, number]> = {
  treble: [60, 81], // C4 (Orta Do) to A5
  bass: [40, 60], // E2 to C4
}

const shift = (n: SpelledNote, octaves: number): SpelledNote => ({
  ...n,
  midi: n.midi + 12 * octaves,
  octave: n.octave + octaves,
})

/** The chord's tones low to high in its inversion, rooted in octave 4. */
export const inversionTones = (c: ReadChord) => invert(chordTones(c.root, c.quality, 4), c.inversion)

/** Every octave shift that puts all of `notes` inside [low, high]. */
function fits(notes: SpelledNote[], [low, high]: [number, number]): number[] {
  const out: number[] = []
  for (let k = -4; k <= 4; k++) if (notes.every((n) => n.midi + 12 * k >= low && n.midi + 12 * k <= high)) out.push(k)
  return out
}

const pick = <T>(items: T[], random: () => number): T => items[Math.floor(random() * items.length)]

/** The notes in one of the octaves where they fit the staff (picked at random), or the nearest one. */
function place(notes: SpelledNote[], staff: 'treble' | 'bass', random: () => number): SpelledNote[] {
  const options = fits(notes, STAFF_RANGE[staff])
  const [low, high] = STAFF_RANGE[staff]
  const k = options.length
    ? pick(options, random)
    : // Too wide for the range: centre it.
      Math.round(((low + high) / 2 - (notes[0].midi + notes[notes.length - 1].midi) / 2) / 12)
  return notes.map((n) => shift(n, k))
}

/** The left hand's bass under a right-hand chord stays low, clear of the right hand. */
const GRAND_BASS: [number, number] = [40, 55]

/** A block chord on one staff, or on the grand staff with the left hand's bass note (once or in octaves). */
export function blockVoicing(chord: ReadChord, staff: ReadStaff, random: () => number = Math.random): Voicing {
  const tones = inversionTones(chord)
  if (staff !== 'grand') return { chord, staff, notes: place(tones, staff, random), broken: false }
  // The left hand plays the bass; the right hand the whole chord, in any position (the bass names the inversion).
  const [bass] = placeIn([tones[0]], GRAND_BASS, random)
  const octave = random() < 0.35 && bass.midi - 12 >= STAFF_RANGE.bass[0]
  const left: ArtNote[] = (octave ? [shift(bass, -1), bass] : [bass]).map((n) => ({ ...n, staff: 1 }))
  const upper = invert(chordTones(chord.root, chord.quality, 4), Math.floor(random() * tones.length) as Inversion)
  const right = place(upper, 'treble', random).map((n): ArtNote => ({ ...n, staff: 0 }))
  return { chord, staff, notes: [...left, ...right], broken: false }
}

function placeIn(notes: SpelledNote[], range: [number, number], random: () => number): SpelledNote[] {
  const options = fits(notes, range)
  return notes.map((n) => shift(n, options.length ? pick(options, random) : 0))
}

/**
 * Notes on both staves moved by whole octaves until they read well: each staff's notes at most one ledger
 * line off it. `byPitch` writes every note below middle C on the bass staff (else each keeps its staff).
 */
function placeGrand(notes: ArtNote[], byPitch: boolean, random: () => number): ArtNote[] {
  const staffOf = (n: ArtNote, midi: number) => (byPitch ? (midi < 60 ? 1 : 0) : (n.staff ?? 0))
  const ok = (k: number) => {
    const staves = notes.map((n) => staffOf(n, n.midi + 12 * k))
    const inRange = notes.every((n, i) => {
      const m = n.midi + 12 * k
      return staves[i] === 1 ? m >= STAFF_RANGE.bass[0] && m <= STAFF_RANGE.bass[1] : m >= 59 && m <= 81
    })
    return (
      inRange && (!byPitch || (staves.filter((s) => s === 1).length >= 2 && staves.filter((s) => s === 0).length >= 2))
    )
  }
  const options = [-4, -3, -2, -1, 0, 1, 2, 3, 4].filter(ok)
  const k = options.length ? pick(options, random) : 0
  return notes.map((n) => {
    const moved = shift(n, k)
    return { ...moved, staff: staffOf(n, moved.midi) }
  })
}

/**
 * A broken chord: `up` 1-3-5-8, `down` the same from the top, `wave` up and back, `leap` 1-5-3-5, `open`
 * 1-5-8-10, `two` two octaves up across both staves, `split` the left hand 1-5-8 and the right hand 3-5-8
 * (Für Elise). Every shape starts from the inversion's lowest note.
 */
export function brokenVoicing(
  chord: ReadChord,
  shape: ArpShape,
  staff: 'treble' | 'bass',
  random: () => number = Math.random,
): Voicing {
  const tones = inversionTones(chord)
  const top = shift(tones[0], 1)
  const fifth = tones[2] ?? tones[1]
  if (shape === 'two' || shape === 'split') {
    const notes: ArtNote[] =
      shape === 'two'
        ? [...tones, ...tones.map((n) => shift(n, 1)), shift(tones[0], 2)]
        : [
            ...[tones[0], fifth, top].map((n): ArtNote => ({ ...n, staff: 1 })),
            ...[tones[1], fifth, top].map((n): ArtNote => ({ ...shift(n, 1), staff: 0 })),
          ]
    return { chord, staff: 'grand', notes: placeGrand(notes, shape === 'two', random), broken: true, shape }
  }
  const order: SpelledNote[] =
    shape === 'up'
      ? [...tones, top]
      : shape === 'down'
        ? [top, ...[...tones].reverse()]
        : shape === 'wave'
          ? [...tones, top, ...[...tones].reverse().slice(0, -1)]
          : shape === 'leap'
            ? [tones[0], fifth, tones[1], fifth]
            : [tones[0], fifth, top, shift(tones[1], 1)]
  const sorted = [...order].sort((a, b) => a.midi - b.midi)
  const placed = place(sorted, staff, random)
  const k = placed[0].octave - sorted[0].octave
  return { chord, staff, notes: order.map((n) => shift(n, k)), broken: true, shape }
}

/** The notes of a voicing that sound together once collapsed: each name once, low to high. */
export function stacked(notes: ArtNote[]): ArtNote[] {
  const out: ArtNote[] = []
  for (const n of [...notes].sort((a, b) => a.midi - b.midi)) if (!out.some((x) => x.midi === n.midi)) out.push(n)
  return out
}

/**
 * Notes written as text, low to high or in the order played: "C4 E4 G4", "F#3 Bb4". On the grand staff a
 * note below middle C goes to the bass staff unless it ends in "/0" (and middle C to the treble unless "/1").
 */
export function notesOf(text: string, grand = false): ArtNote[] {
  return text.split(/\s+/).map((t) => {
    const m = /^([A-G])(##|#|bb|b)?(-?\d)(?:\/([01]))?$/.exec(t)
    if (!m) throw new Error(`Bad note: ${t}`)
    const letter = m[1].toLowerCase() as Letter
    const acc = ({ '': 0, '#': 1, '##': 2, b: -1, bb: -2 } as const)[m[2] ?? ''] as Accidental
    const octave = Number(m[3])
    const midi = (octave + 1) * 12 + LETTER_SEMITONES[letter] + acc
    const note: ArtNote = { letter, acc, octave, midi }
    if (grand) note.staff = m[4] ? (Number(m[4]) as 0 | 1) : midi < 60 ? 1 : 0
    return note
  })
}
