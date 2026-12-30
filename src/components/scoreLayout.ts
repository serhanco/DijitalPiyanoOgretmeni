// How much room a line of a score takes in the score view's drawing units: shared by the score view and by the
// score pictures that split their bars into rows, so the rows are drawn at one scale.

import type { ParsedScore } from '../games/etudes/score'

/** Rough room a bar needs: notes of its busiest lane. */
export function barWeight(score: ParsedScore, bar: number, staves: number[]): number {
  const counts = staves.flatMap((s) =>
    score.staves[s].lanes.map((lane) => lane[bar].filter((e) => e.kind !== 'spacer').length),
  )
  return 40 + 26 * Math.max(1, ...counts)
}

/** Room left of the first bar: the brace of a grand staff. */
export const lineLeft = (staves: number[]) => (staves.length === 2 ? 28 : 8)

/** Room the first bar of a line takes before its notes: clef, key and (at the start) the time signature. */
export const lineHeader = (first: number) => 90 + (first === 0 ? 30 : 0)

/** The width a line of these bars needs at the least. */
export function lineWidth(score: ParsedScore, line: number[], staves: number[]): number {
  const total = line.reduce((sum, b) => sum + barWeight(score, b, staves), 0)
  return lineLeft(staves) + 8 + lineHeader(line[0]) + total
}
