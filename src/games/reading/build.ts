// Writes the quiz of an Akor Okuma Atölyesi lesson from its spec: every
// step's chords drawn from its pool (each in turn, in a shuffled order),
// placed at random on their staves, asked in turn; the bars of real pieces;
// the fixed questions. A new quiz each time the lesson is played. Pure: the
// randomness is passed in.

import { chordTones, type Inversion } from '../../music/chords'
import type { Question, TheorySpec } from '../theory/quiz'
import { excerptQuestion } from './excerpts'
import { figureQuestions } from './figures'
import type { Ask } from './meta'
import {
  ASK_LABELS,
  bassQuestion,
  countQuestion,
  directionQuestion,
  gapQuestion,
  inversionQuestion,
  nameQuestion,
  partsQuestion,
  pictureChords,
  pictureQuestion,
  qualityQuestion,
  rootQuestion,
  shapeQuestion,
  symbolQuestion,
} from './questions'
import { letterSymbol, parseSymbol, type ReadChord } from './read'
import type { ReadingSpec, ReadStep } from './spec'
import { type ArpShape, blockVoicing, brokenVoicing, type ReadStaff, type Voicing } from './voicing'

function shuffle<T>(items: T[], random: () => number): T[] {
  const out = [...items]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

/** Items in turn, from a shuffled order that is shuffled again each time round. */
function cycle<T>(items: T[], random: () => number): () => T {
  let order: T[] = []
  return () => {
    if (!order.length) order = shuffle(items, random)
    return order.shift()!
  }
}

/** Asks about the triad's own shape: no sevenths. */
const TRIAD_ASKS: Ask[] = ['gap', 'shape']

/** The chord written for a question: a symbol with a slash keeps its inversion, else one is drawn. */
function chordFor(symbol: string, inversion: () => Inversion, ask: Ask): ReadChord {
  const chord = parseSymbol(symbol)
  if (symbol.includes('/')) return chord
  const size = chordTones(chord.root, chord.quality, 4).length
  const inv = inversion()
  // A drawn inversion a chord does not have (a third inversion of a triad) falls back to root position.
  return { ...chord, inversion: (inv < size && !(size > 3 && TRIAD_ASKS.includes(ask)) ? inv : 0) as Inversion }
}

/** A seventh chord without its fifth (kept when it is the bass, or when the chord is a triad). */
export function withoutFifth(v: Voicing): Voicing {
  const tones = chordTones(v.chord.root, v.chord.quality, 4)
  if (tones.length < 4 || v.chord.inversion === 2) return v
  const fifth = tones[2]
  return { ...v, notes: v.notes.filter((n) => n.letter !== fifth.letter || n.acc !== fifth.acc) }
}

/** One step's chord written down: broken in a shape, or as a block on its staff. */
export function voice(chord: ReadChord, staff: ReadStaff, shape: ArpShape | null, random: () => number): Voicing {
  if (!shape) return blockVoicing(chord, staff, random)
  return brokenVoicing(chord, shape, staff === 'grand' ? 'treble' : staff, random)
}

/**
 * The questions of a rule-written step. `last` is the chord asked just before (also by the step before), so
 * the same chord does not come twice in a row.
 */
export function stepQuestions(s: ReadStep, random: () => number, last = { symbol: '' }): Question[] {
  const symbols = cycle(s.chords, random)
  const inversions = cycle(s.inversions ?? [0 as Inversion], random)
  const staves = cycle(s.staff, random)
  const shapes = s.shapes ? cycle(s.shapes, random) : () => null
  const pool = s.chords.map((c) => parseSymbol(c))
  const out: Question[] = []
  for (let i = 0; i < s.count; i++) {
    const ask = s.ask[i % s.ask.length]
    // The same chord twice in a row is drawn again (a pool of one chord cannot help it).
    let chord = chordFor(symbols(), inversions, ask)
    for (let tries = 0; tries < 4 && letterSymbol(chord) === last.symbol && s.chords.length > 1; tries++)
      chord = chordFor(symbols(), inversions, ask)
    last.symbol = letterSymbol(chord)
    const shape = shapes()
    const v = voice(chord, staves(), shape, random)
    const q = question(ask, s.noFifth ? withoutFifth(v) : v, s, pool, random)
    // Renkli akorlar: Do-Mi-Sol-La over Do is read as Do6 in this step.
    if (s.sixths && q.read) q.read = { ...q.read, sixths: true }
    out.push(q)
  }
  return out
}

function question(ask: Ask, v: Voicing, s: ReadStep, pool: ReadChord[], random: () => number): Question {
  const options = s.options ?? 3
  switch (ask) {
    case 'name':
      return nameQuestion(v, random, options, s.distract, pool)
    case 'root':
      return rootQuestion(v, !!s.byKey)
    case 'inversion':
      return inversionQuestion(v)
    case 'quality':
      return qualityQuestion(v, !!s.withDim, s.distract, pool)
    case 'symbol':
      return symbolQuestion(v, random, s.distract, pool)
    case 'gap':
      return gapQuestion(v)
    case 'parts':
      return partsQuestion(v, random)
    case 'shape':
      return shapeQuestion(v)
    case 'bass':
      return bassQuestion(v)
    case 'direction':
      return directionQuestion(v, s.shapes ?? ['up', 'down', 'wave'])
    case 'count':
      return countQuestion(v)
    case 'picture': {
      // The wrong pictures: tempting chords written on the same staff in the same way.
      const others = pictureChords(v.chord, options - 1, random, s.distract, pool).map((w) => ({
        voicing: voice(w.chord, v.staff, v.shape ?? null, random),
        trap: w.trap,
      }))
      return pictureQuestion(v, others, s.bySymbol ? 'symbol' : 'name')
    }
    default:
      throw new Error(`A rule-written chord step cannot ask ${ask}`)
  }
}

/** The quiz of a reading lesson. */
export function buildReading(spec: ReadingSpec, random: () => number = Math.random): TheorySpec {
  const last = { symbol: '' }
  const questions = spec.steps.flatMap((step): Question[] =>
    'question' in step
      ? [step.question]
      : 'excerpt' in step
        ? [excerptQuestion(step.excerpt, random)]
        : 'figure' in step
          ? figureQuestions(step.figure, random)
          : stepQuestions(step, random, last),
  )
  const ordered = spec.shuffle ? shuffle(questions, random) : questions
  const topics = Object.fromEntries(
    [...new Set(ordered.map((q) => q.topic))].map((t) => [t, ASK_LABELS[t as Ask] ?? t]),
  )
  return { cards: spec.cards, questions: ordered, topics }
}
