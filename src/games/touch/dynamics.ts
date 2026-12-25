// Dokunuş: how hard a key is struck, read against the learner's own range.
// Every keyboard answers the same stroke with a different MIDI velocity
// (a Clavinova and an Akai do not agree), so a short calibration finds the
// softest and the loudest stroke on each keyboard and the dynamics are
// judged inside that range. Pure: no React, no storage.

export type Dynamic = 'p' | 'mp' | 'mf' | 'f'

export const DYNAMICS: Dynamic[] = ['p', 'mp', 'mf', 'f']

/** The softest and the loudest stroke of a keyboard, as velocities 0..1. */
export interface TouchRange {
  soft: number
  loud: number
}

/** Used until a keyboard is calibrated. */
export const DEFAULT_RANGE: TouchRange = { soft: 0.2, loud: 0.85 }

/** Softest and loudest strokes closer than this are not a range: the calibration asks again. */
export const MIN_RANGE = 0.15

/** Strokes asked for at each end in the calibration. */
export const CALIBRATION_STROKES = 3

export const DYNAMIC_NAMES: Record<Dynamic, string> = {
  p: 'p (piyano): hafif',
  mp: 'mp (mezzo piyano): biraz hafif',
  mf: 'mf (mezzo forte): biraz güçlü',
  f: 'f (forte): güçlü',
}

/** Bands of the 0..1 level, with four dynamics in play. Neighbours overlap a little. */
const FOUR: Record<Dynamic, [number, number]> = {
  p: [0, 0.3],
  mp: [0.25, 0.55],
  mf: [0.45, 0.75],
  f: [0.7, 1],
}

/** Bands when a lesson only asks for p and f: the middle is split between them. */
const TWO: Record<Dynamic, [number, number]> = {
  p: [0, 0.45],
  mp: [0.25, 0.55],
  mf: [0.45, 0.75],
  f: [0.55, 1],
}

/** Outside the band the score falls to 0 over this distance. */
const FALLOFF = 0.2

export function median(values: number[]): number {
  const s = [...values].sort((a, b) => a - b)
  const mid = Math.floor(s.length / 2)
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2
}

/** The range from the calibration's soft and loud strokes, or null when they are too close to tell apart. */
export function rangeFrom(soft: number[], loud: number[]): TouchRange | null {
  if (!soft.length || !loud.length) return null
  const range = { soft: median(soft), loud: median(loud) }
  return range.loud - range.soft >= MIN_RANGE ? range : null
}

/** A velocity as a level inside the range: 0 = the softest stroke, 1 = the loudest. */
export function levelOf(velocity: number, range: TouchRange): number {
  return Math.min(1, Math.max(0, (velocity - range.soft) / (range.loud - range.soft)))
}

export function bandOf(mark: Dynamic, twoLevels: boolean): [number, number] {
  return (twoLevels ? TWO : FOUR)[mark]
}

/** How well a level fits a mark: 1 inside its band, less the further outside. `dir` says which way to go. */
export function judgeDynamic(
  level: number,
  mark: Dynamic,
  twoLevels: boolean,
): { score: number; dir: 'softer' | 'louder' | null } {
  const [lo, hi] = bandOf(mark, twoLevels)
  if (level < lo) return { score: Math.max(0, 1 - (lo - level) / FALLOFF), dir: 'louder' }
  if (level > hi) return { score: Math.max(0, 1 - (level - hi) / FALLOFF), dir: 'softer' }
  return { score: 1, dir: null }
}

/** Lessons with only p and f get the wider bands. */
export function usesTwoLevels(marks: (Dynamic | undefined)[]): boolean {
  return marks.every((m) => !m || m === 'p' || m === 'f')
}
