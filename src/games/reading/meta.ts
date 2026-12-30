// What a reading question asks and reads, kept on the question for the
// report (topics, confusions, speed), the review cards and the tests that
// check every answer key against the notes shown.

import type { SpelledNote } from '../../music/scales'
import type { PatternId } from './patterns'
import type { ReadChord } from './read'
import type { ReadStaff } from './voicing'

/** What is asked about the chord (or the picture). */
export type Ask =
  /** "Bu akor hangisi?" */
  | 'name'
  /** "Kökü hangisi?": an option, or a key to press. */
  | 'root'
  /** Kök durum, 1. çevrim, 2. çevrim (3. çevrim). */
  | 'inversion'
  /** Majör, minör, eksik. */
  | 'quality'
  /** "C/E", "Am". */
  | 'symbol'
  /** Where the gap of an inversion is: above, below, none. */
  | 'gap'
  /** Root, third or fifth: the note pointed at. */
  | 'parts'
  /** All on lines, all in spaces, or mixed. */
  | 'shape'
  /** Which picture is the chord named. */
  | 'picture'
  /** The lowest note. */
  | 'bass'
  /** How an arpeggio moves: up, down, a wave. */
  | 'direction'
  /** How many different note names a bar has. */
  | 'count'
  /** Which accompaniment pattern: blok, Alberti, um-pa-pa… */
  | 'pattern'
  /** The chord's degree in the key: I, ii, V7… */
  | 'degree'
  /** The key a signature (and the last chord) gives. */
  | 'key'
  /** Which named progression four bars make. */
  | 'progression'
  /** How a phrase ends: tam, yarım, plagal, aldatıcı kadans. */
  | 'cadence'
  /** The chord of an empty bar in a named progression. */
  | 'missing'
  /** Which bar holds the chord named. */
  | 'find'
  /** The bass held under a pedal point. */
  | 'pedal'

/** How the chord is written: stacked, broken, in a real piece, in an accompaniment pattern written by rule. */
export type Texture = 'block' | 'broken' | 'piece' | 'pattern'

/** Why a wrong option is tempting: the report counts the confusions by these. */
export type Trap =
  /** Took the lowest note for the root. */
  | 'bass'
  /** Same root, the other colour (major for minor). */
  | 'colour'
  /** A chord sharing two notes with the right one. */
  | 'shared'
  /** Another inversion. */
  | 'inversion'
  /** A neighbouring note name. */
  | 'neighbour'
  /** A seventh chord taken for the triad under it. */
  | 'triad'
  /** The relative key: the same signature, the other mode. */
  | 'relative'
  /** A degree off by one, or the chord counted from the wrong note. */
  | 'degree'
  /** Renkli akorlar: a note added or overlooked (Do6 for Do Majör, Sol7 for Sol9). */
  | 'added'
  /** The same notes under another name (Do sus2 and Sol sus4; Do6 and La Minör 7). */
  | 'twin'
  /** sus2 taken for sus4, or the other way. */
  | 'sus'

export interface ReadMeta {
  ask: Ask
  /** Renkli akorlar: four notes like Do-Mi-Sol-La are read as a sixth chord over their lowest note (Do6). */
  sixths?: boolean
  /** The chord read (none for questions about a single note's place or a picture's shape). */
  chord?: ReadChord
  staff?: ReadStaff
  texture?: Texture
  /** The notes the answer is read from, as drawn. */
  notes?: SpelledNote[]
  /** By option index: why that wrong option is tempting. */
  traps?: Partial<Record<number, Trap>>
  /** Not a review card: a piece's bar, or a question about the picture rather than the chord. */
  noCard?: boolean
  /** The piece a bar comes from (score id). */
  piece?: string
  /** The accompaniment pattern the chord is written in. */
  pattern?: PatternId
  /** The key the chord is read in (degree, progression and cadence questions), e.g. "G", "Am". */
  key?: string
  /** The numerals of the bars shown (progression, cadence, key, missing link and find questions). */
  numerals?: string[]
}

/** A change in reading time worth a word: at least this much, so the two times shown (to a tenth) differ. */
export const SPEED_STEP_MS = 150
