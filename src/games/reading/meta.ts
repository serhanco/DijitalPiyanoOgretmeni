// What a reading question asks and reads, kept on the question for the
// report (topics, confusions, speed), the review cards and the tests that
// check every answer key against the notes shown.

import type { SpelledNote } from '../../music/scales'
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

/** How the chord is written. */
export type Texture = 'block' | 'broken' | 'piece'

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

export interface ReadMeta {
  ask: Ask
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
}

/** A change in reading time worth a word: at least this much, so the two times shown (to a tenth) differ. */
export const SPEED_STEP_MS = 150
