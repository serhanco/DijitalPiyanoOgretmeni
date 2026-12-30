// Building blocks of the Akor Okuma Atölyesi's lessons: a lesson, its cards
// and their pictures (chords on a staff, bars of a piece, an accompaniment
// written by rule), and the kinds of steps. Data only: the questions are
// written when a lesson is played (build.ts), so the first screen stays light.

import { fitKeyboard } from '../../music/notes'
import type { NoteLesson } from '../noteHunter/lessons'
import type { ChordArtItem, Illustration, TheoryCard } from '../theory/quiz'
import type { FigureArt, PatternId } from './patterns'
import type { Excerpt, FigureStep, ReadingSpec, ReadingStep, ReadStep } from './spec'
import { notesOf, type ReadStaff } from './voicing'

/** Root questions are answered on one octave from middle C ("in any octave"). */
export const KEYBOARD = fitKeyboard([60, 71], { fromDo: true })

export function readingLesson(
  id: string,
  title: string,
  description: string,
  reading: ReadingSpec,
  extra: Partial<NoteLesson> = {},
): NoteLesson {
  return {
    id,
    kind: 'reading',
    title,
    description,
    clef: 'treble',
    notes: [],
    length: 0,
    keyboard: KEYBOARD,
    reading,
    ...extra,
  }
}

/** Chords drawn on a card: [notes as text, how they are marked]. */
export function art(staff: ReadStaff, ...items: [string, Partial<ChordArtItem>?][]): Illustration {
  return {
    kind: 'chords',
    staff,
    items: items.map(([notes, extra]) => ({ notes: notesOf(notes, staff === 'grand'), ...extra })),
  }
}

export const card = (title: string, text: string, picture?: Illustration): TheoryCard => ({
  title,
  text,
  ...(picture && { art: picture }),
})

export const score = (piece: string, bars: [number, number], more: Partial<Illustration & { kind: 'score' }> = {}) =>
  ({ kind: 'score', piece, bars, ...more }) as Illustration

export const step = (s: ReadStep): ReadingStep => s
export const excerpt = (e: Excerpt): ReadingStep => ({ excerpt: e })

export const figure = (f: FigureStep): ReadingStep => ({ figure: f })

/** The left-hand patterns: drawn alone when no tune goes above them (as `patterns.ts` writes them). */
const LEFT_ONLY: PatternId[] = ['umpa', 'waltz', 'ragtime', 'alberti', 'broken', 'open']

/** An accompaniment written by rule as a card's picture: a key, numerals, a pattern. */
export function figureArt(
  key: string,
  numerals: string[],
  pattern: PatternId,
  more: Partial<FigureArt> = {},
  extra: Partial<Extract<Illustration, { kind: 'score' }>> = {},
): Illustration {
  const alone = LEFT_ONLY.includes(pattern) && !more.melody
  return {
    kind: 'score',
    piece: `kalip-${pattern}`,
    figure: { key, numerals, pattern, ...more },
    bars: [0, numerals.length - 1],
    staves: alone ? [1] : [0, 1],
    ...extra,
  }
}

/** Numerals written above the bars of a picture. */
export const numeralsAbove = (numerals: string[]): Record<number, string> =>
  Object.fromEntries(numerals.map((n, i) => [i, n]))
