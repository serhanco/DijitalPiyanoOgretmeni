// What a lesson of the Akor Okuma Atölyesi is made of: explanation cards,
// then steps that become questions each time the lesson is played (new
// chords, octaves and options every time), bars of real pieces, and fixed
// questions. `build.ts` turns a spec into the quiz the theory screen plays.

import type { Inversion } from '../../music/chords'
import type { Question, TheoryCard } from '../theory/quiz'
import type { Ask } from './meta'
import type { Distract } from './questions'
import type { PatternId } from './patterns'
import type { ArpShape, ReadStaff } from './voicing'

/** Questions written by rule: chords drawn from a pool, written on the staves given, asked in turn. */
export interface ReadStep {
  /** What to ask, in turn. */
  ask: Ask[]
  /** Letter symbols to draw from; a slash fixes the inversion ("C/E"). */
  chords: string[]
  /** Inversions to draw from for symbols without a slash (default root position only). */
  inversions?: Inversion[]
  staff: ReadStaff[]
  /** Broken chords in these shapes, in turn; block chords when left out. */
  shapes?: ArpShape[]
  count: number
  /** Options of the name and picture questions (default 3). */
  options?: number
  /** Root questions answered on the keyboard. */
  byKey?: boolean
  /** Majör, minör and eksik among the colour options. */
  withDim?: boolean
  /** How the wrong names are picked (default the readers' classic mistakes). */
  distract?: Distract
  /** Picture questions name the chord by its symbol ("Hangisi C/E?"). */
  bySymbol?: boolean
  /** Seventh chords written without their fifth (Sol-Si-Fa), as real music often does; not when the fifth is the bass. */
  noFifth?: boolean
  /** Renkli akorlar: four notes like Do-Mi-Sol-La are read over their lowest note as a sixth chord (Do6). */
  sixths?: boolean
}

/** A bar (or some beats of it) of a real piece read as a chord. */
export interface Excerpt {
  /** Score id: an Etüt Kitaplığı piece or one of the Atölye's own (`pieces.ts`). */
  piece: string
  /** Bars shown, from 0 as in the score (an upbeat bar is bar 0). */
  bars: [number, number]
  /** The bar read, from 0. */
  bar: number
  /** Its beats, in quarter beats from the bar's start (default the whole bar). */
  beats?: [number, number]
  /** Staves shown, 0 the upper (default both). */
  staves?: number[]
  /** Staves whose notes make the chord (default the shown ones). */
  from?: number[]
  /** The chord the marked notes make, as a letter symbol ("Dm7/C"): the tests check it against the notes. */
  chord: string
  ask: 'name' | 'symbol' | 'inversion' | 'root' | 'count' | 'degree' | 'pattern' | 'find' | 'progression' | 'pedal'
  /** Chord names written above other bars of the excerpt (from 0): the ones already read. */
  labels?: Record<number, string>
  /** Said first in the explanation: where to look. */
  hint?: string
  /** Degree and progression questions: the key the chords are read in ("G", "Am"). */
  key?: string
  /** Pattern questions: the bar's accompaniment pattern (the tests read it back from the notes). */
  pattern?: PatternId
  /** Progression questions: its id (`PROGRESSIONS`); every bar of `bars` is one of its chords. */
  progression?: string
  /** Over a pedal point: the chord is read from the notes above the held bass. */
  above?: boolean
}

/** Questions on accompaniments written by rule (patterns.ts): a few bars in a key, asked in turn. */
export interface FigureStep {
  ask: FigureAsk[]
  /** Patterns drawn in turn. */
  patterns: PatternId[]
  /** Keys drawn in turn ("G", "Am"); a progression in the other mode takes a key of its mode. */
  keys: string[]
  /** Progressions drawn in turn (ids of `PROGRESSIONS`); default by what is asked. */
  progressions?: string[]
  /** A tune above the left-hand patterns: always, never (the default) or every other question. */
  melody?: boolean | 'some'
  count: number
  /** Patterns offered in a pattern question (default: the step's own and the ones easily taken for them). */
  choices?: PatternId[]
  /** Seventh chords: degree questions on them, and the dominant over a pedal point a seventh. */
  sevenths?: boolean
  options?: number
}

export type FigureAsk = Extract<
  Ask,
  'pattern' | 'name' | 'degree' | 'key' | 'progression' | 'cadence' | 'missing' | 'find' | 'pedal'
>

export type ReadingStep = ReadStep | { excerpt: Excerpt } | { question: Question } | { figure: FigureStep }

export interface ReadingSpec {
  cards: TheoryCard[]
  steps: ReadingStep[]
  /** The questions in a random order (the level tests); else in the order written. */
  shuffle?: boolean
}
