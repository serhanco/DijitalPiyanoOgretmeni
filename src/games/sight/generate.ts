// Günün Deşifresi: a short piece written by rule, new every day, to be read
// at first sight and played on the metronome without stopping. Two-bar
// phrases that mostly move by step, the first ending on an open note (the
// fifth or the second), the last on the tonic. Higher levels bring new
// positions and keys, 3/4, eighths and the left hand. Written in the import
// format (`ScoreSource`), so the score view and the engines read it like an
// étude. Pure: the same seed always gives the same piece.

import { degrees, keyName, noteText } from '../etudes/drills'
import type { ScoreSource } from '../etudes/score'

export interface SightLevel {
  level: number
  title: string
  /** Tonics the pieces are written in (major keys). */
  keys: string[]
  /** Degrees the right hand moves between (0 = the tonic). */
  range: [number, number]
  time: [number, number]
  /** Rhythms of the bars inside a phrase, and of the bar that ends one. */
  cells: string[]
  endCells: string[]
  bars: number
  /** Share of moves that leap a third or more. */
  leaps: number
  /** The left hand holds the tonic or the dominant under each bar. */
  left: boolean
  bpm: number
  /** Five-finger position: the first note shows its finger. */
  fingers: boolean
}

const FOUR = ['q q q q', 'h q q', 'q q h', 'h h']
const FOUR_END = ['h h', 'w', 'q q h']
const EIGHTS = ['q q q q', 'h q q', '8 8 q q q', 'q 8 8 h', 'q q 8 8 q', '8 8 8 8 h']
const THREE = ['q q q', 'h q', 'q h']

export const SIGHT_LEVELS: SightLevel[] = [
  {
    level: 1,
    title: 'Do pozisyonu',
    keys: ['C'],
    range: [0, 4],
    time: [4, 4],
    cells: FOUR,
    endCells: FOUR_END,
    bars: 4,
    leaps: 0.1,
    left: false,
    bpm: 60,
    fingers: true,
  },
  {
    level: 2,
    title: 'Sol ve Fa pozisyonu',
    keys: ['G', 'F'],
    range: [0, 4],
    time: [4, 4],
    cells: FOUR,
    endCells: FOUR_END,
    bars: 4,
    leaps: 0.2,
    left: false,
    bpm: 63,
    fingers: true,
  },
  {
    level: 3,
    title: 'Üç dörtlük',
    keys: ['C', 'G', 'F'],
    range: [0, 4],
    time: [3, 4],
    cells: THREE,
    endCells: ['h.'],
    bars: 6,
    leaps: 0.2,
    left: false,
    bpm: 72,
    fingers: true,
  },
  {
    level: 4,
    title: 'Pozisyonun dışına',
    keys: ['C', 'G'],
    range: [-2, 7],
    time: [4, 4],
    cells: FOUR,
    endCells: FOUR_END,
    bars: 6,
    leaps: 0.25,
    left: false,
    bpm: 66,
    fingers: false,
  },
  {
    level: 5,
    title: 'Sekizlikler',
    keys: ['C', 'G', 'F'],
    range: [0, 5],
    time: [4, 4],
    cells: EIGHTS,
    endCells: FOUR_END,
    bars: 6,
    leaps: 0.15,
    left: false,
    bpm: 60,
    fingers: false,
  },
  {
    level: 6,
    title: 'Yeni tonlar',
    keys: ['D', 'Bb', 'A'],
    range: [0, 5],
    time: [4, 4],
    cells: EIGHTS,
    endCells: FOUR_END,
    bars: 8,
    leaps: 0.2,
    left: false,
    bpm: 63,
    fingers: false,
  },
  {
    level: 7,
    title: 'İki el',
    keys: ['C', 'G', 'F'],
    range: [0, 4],
    time: [4, 4],
    cells: FOUR,
    endCells: FOUR_END,
    bars: 6,
    leaps: 0.15,
    left: true,
    bpm: 60,
    fingers: true,
  },
  {
    level: 8,
    title: 'İki el, sekizlikli',
    keys: ['C', 'G', 'F', 'D', 'Bb'],
    range: [0, 5],
    time: [4, 4],
    cells: EIGHTS,
    endCells: FOUR_END,
    bars: 8,
    leaps: 0.2,
    left: true,
    bpm: 60,
    fingers: false,
  },
]

export const SIGHT_MAX_LEVEL = SIGHT_LEVELS.length

export const sightLevel = (level: number) => SIGHT_LEVELS[Math.min(SIGHT_MAX_LEVEL, Math.max(1, level)) - 1]

/** A small seeded random generator (mulberry32) from a text. */
export function seeded(text: string): () => number {
  let h = 1779033703 ^ text.length
  for (let i = 0; i < text.length; i++) {
    h = Math.imul(h ^ text.charCodeAt(i), 3432918353)
    h = (h << 13) | (h >>> 19)
  }
  let a = h >>> 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const pick = <T>(list: T[], random: () => number): T => list[Math.floor(random() * list.length)]

/** Lengths of a cell: "q 8 8 h" → ["q", "8", "8", "h"]. */
const lengths = (cell: string) => cell.split(' ')

export interface SightPiece {
  score: ScoreSource
  /** The right hand's degrees, note by note (for the tests). */
  degrees: number[]
  key: string
}

/** The piece for `seed` at a level. */
export function sightPiece(def: SightLevel, seed: string): SightPiece {
  const random = seeded(seed)
  const tonic = pick(def.keys, random)
  const [lo, hi] = def.range
  const rh = degrees(tonic, 'major', 4)
  const lh = degrees(tonic, 'major', ['C', 'D', 'E', 'F'].includes(tonic) ? 3 : 2)
  const phrases = def.bars / 2
  const right: string[] = []
  const left: string[] = []
  const all: number[] = []
  let at = def.fingers
    ? 0
    : pick(
        [0, 2, 4].filter((d) => d >= lo && d <= hi),
        random,
      )
  let repeats = 0

  const move = () => {
    const leap = random() < def.leaps
    const size = leap ? pick([2, 2, 3, 4], random) : random() < 0.15 && repeats < 1 ? 0 : 1
    let dir = random() < 0.5 ? -1 : 1
    if (at + dir * size > hi || at + dir * size < lo) dir = -dir
    const next = Math.min(hi, Math.max(lo, at + dir * size))
    repeats = next === at ? repeats + 1 : 0
    at = next
  }

  for (let p = 0; p < phrases; p++) {
    const last = p === phrases - 1
    // The first phrase may end on the fifth or the second (a question), the others on the tonic (the answer).
    const target = last
      ? 0
      : p % 2 === 0
        ? pick(
            [4, 1].filter((d) => d >= lo && d <= hi),
            random,
          )
        : 0
    for (let b = 0; b < 2; b++) {
      const end = b === 1
      const cell = lengths(pick(end ? def.endCells : def.cells, random))
      const bar: number[] = []
      cell.forEach((_, i) => {
        if (all.length || i) move()
        bar.push(at)
        all.push(at)
      })
      if (end) {
        // Land on the target by step: the note before it is a neighbour.
        const n = bar.length
        bar[n - 1] = target
        if (n > 1 && Math.abs(bar[n - 2] - target) > 2) bar[n - 2] = Math.min(hi, target + 1)
        all.splice(all.length - n, n, ...bar)
        at = target
      }
      right.push(
        cell
          .map((len, i) => {
            const finger = def.fingers && right.length === 0 && i === 0 ? bar[i] + 1 : undefined
            return `${noteText(rh(bar[i]), finger)}/${len}`
          })
          .join(' '),
      )
      // The left hand: the dominant under a bar that starts on 2, 5 or 7, or that ends a question.
      const dominant = end ? target !== 0 : [1, 4, 6].includes(((bar[0] % 7) + 7) % 7)
      const whole = def.time[0] === 3 ? 'h.' : 'w'
      left.push(def.left ? `${noteText(lh(dominant ? -3 : 0))}/${whole}` : 'R')
    }
  }

  const key = keyName(tonic, 'major')
  return {
    key,
    degrees: all,
    score: {
      id: `sight-${seed}`,
      mutopia: null,
      title: 'Günün Deşifresi',
      composer: null,
      opus: null,
      source: 'Dijital Piyano Öğretmeni, kurala göre yazıldı',
      typesetter: null,
      licence: 'Public Domain',
      time: def.time,
      key,
      pickup: 0,
      bars: def.bars,
      bpm: def.bpm,
      staves: [
        { clef: 'treble', voices: [right] },
        { clef: 'bass', voices: [left] },
      ],
    },
  }
}
