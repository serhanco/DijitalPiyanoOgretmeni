// Akor Postası's post, level by level: what the envelopes' stamps carry (the
// chords each level of the Akor Okuma Atölyesi reads, written by rule), how
// the boxes are labelled, how long an envelope takes along the belt, and the
// golden envelopes: one bar of a real piece, a chord the level's lessons
// read there (the tests check each against the notes). Data only.

import type { Inversion } from '../../music/chords'
import type { PatternId } from './patterns'
import type { Excerpt } from './spec'
import type { ArpShape, ReadStaff } from './voicing'

/** How the boxes are labelled: chord names, letter symbols, degrees in a key, named progressions. */
export type PostLabel = 'name' | 'symbol' | 'degree' | 'progression'

/** A bar of a real piece on a golden envelope (`ask` is set by the deck's labels). */
export type GoldenExcerpt = Omit<Excerpt, 'ask'>

interface DeckBase {
  level: number
  label: PostLabel
  /** Boxes at the counter. */
  boxes: number
  /** Seconds an envelope takes along the belt before any run of right answers speeds it up. */
  seconds: number
  golden: GoldenExcerpt[]
}

export type PostDeck =
  /** Chords drawn from a pool, stacked or broken, on the staves given. */
  | (DeckBase & {
      kind: 'chords'
      label: 'name' | 'symbol'
      chords: string[]
      inversions: Inversion[]
      staves: ReadStaff[]
      shapes?: ArpShape[]
      /** Dominant sevenths now and then without their fifth, as real music writes them. */
      noFifth?: boolean
      /** Renkli akorlar: boxes of the chords a reader takes each for; Do-Mi-Sol-La is read as Do6. */
      renkli?: boolean
    })
  /** One bar of an accompaniment pattern in a key: the chord is named. */
  | (DeckBase & { kind: 'figures'; label: 'name'; keys: string[]; patterns: PatternId[] })
  /** One bar in a key, its signature written: the chord's degree. */
  | (DeckBase & { kind: 'degrees'; label: 'degree'; keys: string[]; patterns: PatternId[] })
  /** Four bars in a key: the named progression. */
  | (DeckBase & { kind: 'progressions'; label: 'progression'; keys: string[]; patterns: PatternId[] })

const WHITE = ['C', 'F', 'G', 'Am', 'Dm', 'Em']

export const POST_DECKS: PostDeck[] = [
  {
    level: 1,
    kind: 'chords',
    label: 'name',
    boxes: 3,
    seconds: 8,
    chords: [...WHITE, 'D', 'A', 'E', 'Cm', 'Gm'],
    inversions: [0],
    staves: ['treble'],
    golden: [],
  },
  {
    level: 2,
    kind: 'chords',
    label: 'name',
    boxes: 3,
    seconds: 9,
    chords: [...WHITE, 'D', 'A', 'Bb'],
    inversions: [0],
    staves: ['bass', 'grand'],
    golden: [
      { piece: 'burgmuller-100-1', bars: [0, 0], bar: 0, staves: [1], chord: 'C' },
      { piece: 'burgmuller-100-2', bars: [2, 2], bar: 2, staves: [1], chord: 'Am' },
      { piece: 'burgmuller-100-16', bars: [0, 0], bar: 0, staves: [1], chord: 'Gm' },
      { piece: 'burgmuller-100-16', bars: [2, 2], bar: 2, staves: [1], chord: 'Cm' },
      { piece: 'chopin-28-20', bars: [0, 0], bar: 0, beats: [3, 4], chord: 'Cm' },
      { piece: 'chopin-28-20', bars: [1, 1], bar: 1, beats: [0, 1], chord: 'Ab' },
      { piece: 'chopin-28-20', bars: [1, 1], bar: 1, beats: [1, 2], chord: 'Db' },
    ],
  },
  {
    level: 3,
    kind: 'chords',
    label: 'symbol',
    boxes: 4,
    seconds: 10,
    chords: [...WHITE, 'D', 'A', 'Bb', 'E'],
    inversions: [0, 1, 2],
    staves: ['treble', 'bass'],
    golden: [
      { piece: 'burgmuller-100-1', bars: [1, 1], bar: 1, staves: [1], chord: 'F/C' },
      { piece: 'burgmuller-100-2', bars: [4, 4], bar: 4, staves: [1], chord: 'Dm/A' },
      { piece: 'burgmuller-100-2', bars: [6, 6], bar: 6, staves: [1], chord: 'C/G' },
      { piece: 'tchaikovsky-39-1', bars: [1, 1], bar: 1, beats: [0, 1], chord: 'C/E' },
      { piece: 'tchaikovsky-39-1', bars: [2, 2], bar: 2, beats: [2, 3], chord: 'Am/C' },
      { piece: 'chopin-28-20', bars: [0, 0], bar: 0, beats: [3, 4], chord: 'Cm' },
    ],
  },
  {
    level: 4,
    kind: 'chords',
    label: 'name',
    boxes: 3,
    seconds: 10,
    chords: [...WHITE, 'D', 'A', 'Bb'],
    inversions: [0],
    staves: ['treble', 'bass'],
    shapes: ['up', 'down', 'wave'],
    golden: [
      { piece: 'bach-bwv846', bars: [3, 3], bar: 3, chord: 'C' },
      { piece: 'bach-bwv846', bars: [4, 4], bar: 4, chord: 'Am/C' },
      { piece: 'bach-bwv846', bars: [6, 6], bar: 6, chord: 'G/B' },
      { piece: 'bach-bwv846', bars: [10, 10], bar: 10, chord: 'G' },
      { piece: 'beethoven-woo59', bars: [3, 3], bar: 3, chord: 'E' },
      { piece: 'beethoven-woo59', bars: [17, 17], bar: 17, beats: [0, 0.75], chord: 'C' },
      { piece: 'beethoven-woo59', bars: [18, 18], bar: 18, beats: [0, 0.75], chord: 'G' },
      { piece: 'beethoven-woo59', bars: [19, 19], bar: 19, beats: [0, 0.75], chord: 'Am' },
    ],
  },
  {
    level: 5,
    kind: 'figures',
    label: 'name',
    boxes: 3,
    seconds: 11,
    keys: ['C', 'G', 'F', 'D', 'Am', 'Em', 'Dm'],
    patterns: ['block', 'umpa', 'waltz', 'alberti', 'broken', 'open', 'bach'],
    golden: [
      { piece: 'tchaikovsky-39-1', bars: [0, 0], bar: 0, beats: [0, 1], chord: 'G' },
      { piece: 'joplin-entertainer', bars: [5, 5], bar: 5, beats: [0, 1], staves: [1], chord: 'F' },
      { piece: 'joplin-entertainer', bars: [5, 5], bar: 5, beats: [1, 2], staves: [1], chord: 'C/E' },
      { piece: 'burgmuller-100-2', bars: [1, 1], bar: 1, staves: [1], chord: 'Am' },
      { piece: 'chopin-28-6', bars: [0, 0], bar: 0, beats: [0, 1], staves: [1], chord: 'Bm' },
      { piece: 'bach-bwv999', bars: [6, 6], bar: 6, chord: 'Cm' },
      { piece: 'bach-bwv846', bars: [24, 24], bar: 24, chord: 'C/G' },
      { piece: 'beethoven-woo59', bars: [2, 2], bar: 2, chord: 'Am' },
    ],
  },
  {
    level: 6,
    kind: 'chords',
    label: 'symbol',
    boxes: 4,
    seconds: 11,
    chords: ['G7', 'C7', 'D7', 'A7', 'E7', 'F7', 'Cmaj7', 'Fmaj7', 'Gmaj7', 'Dm7', 'Am7', 'Em7', 'B°7', 'C#°7', 'Bø7'],
    inversions: [0, 1, 2, 3],
    staves: ['treble', 'bass'],
    noFifth: true,
    golden: [
      { piece: 'bach-bwv846', bars: [1, 1], bar: 1, chord: 'Dm7/C' },
      { piece: 'bach-bwv846', bars: [2, 2], bar: 2, chord: 'G7/B' },
      { piece: 'bach-bwv846', bars: [5, 5], bar: 5, chord: 'D7/C' },
      { piece: 'bach-bwv846', bars: [7, 7], bar: 7, chord: 'Cmaj7/B' },
      { piece: 'bach-bwv846', bars: [8, 8], bar: 8, chord: 'Am7' },
      { piece: 'bach-bwv846', bars: [9, 9], bar: 9, chord: 'D7' },
      { piece: 'bach-bwv846', bars: [11, 11], bar: 11, chord: 'C#°7/G' },
      { piece: 'bach-bwv846', bars: [13, 13], bar: 13, chord: 'B°7/F' },
      { piece: 'bach-bwv846', bars: [15, 15], bar: 15, chord: 'Fmaj7/E' },
      { piece: 'beethoven-13-2', bars: [0, 0], bar: 0, beats: [1, 2], chord: 'Eb7/Db' },
      { piece: 'beethoven-13-2', bars: [1, 1], bar: 1, beats: [1, 2], chord: 'Eb7/G' },
      { piece: 'joplin-entertainer', bars: [6, 6], bar: 6, beats: [1, 2], staves: [1], chord: 'G7' },
      { piece: 'chopin-28-4', bars: [3, 3], bar: 3, beats: [2, 3], chord: 'Bø7/F' },
    ],
  },
  {
    level: 7,
    kind: 'degrees',
    label: 'degree',
    boxes: 4,
    seconds: 11,
    keys: ['C', 'G', 'F', 'D', 'Bb', 'Am', 'Em', 'Dm'],
    patterns: ['block', 'umpa', 'waltz', 'broken'],
    golden: [
      { piece: 'tchaikovsky-39-1', bars: [0, 0], bar: 0, beats: [0, 1], chord: 'G', key: 'G' },
      { piece: 'tchaikovsky-39-1', bars: [1, 1], bar: 1, beats: [0, 1], chord: 'C/E', key: 'G' },
      { piece: 'tchaikovsky-39-1', bars: [2, 2], bar: 2, beats: [0, 1], chord: 'D', key: 'G' },
      { piece: 'tchaikovsky-39-1', bars: [2, 2], bar: 2, beats: [1, 2], chord: 'Em', key: 'G' },
      { piece: 'tchaikovsky-39-1', bars: [5, 5], bar: 5, beats: [0, 1], chord: 'D7/F#', key: 'G' },
      { piece: 'beethoven-13-2', bars: [0, 0], bar: 0, beats: [0, 1], chord: 'Ab', key: 'Ab' },
      { piece: 'beethoven-13-2', bars: [0, 0], bar: 0, beats: [1, 2], chord: 'Eb7/Db', key: 'Ab' },
      { piece: 'beethoven-woo59', bars: [2, 2], bar: 2, chord: 'Am', key: 'Am' },
      { piece: 'burgmuller-100-16', bars: [2, 2], bar: 2, staves: [1], chord: 'Cm', key: 'Gm' },
      { piece: 'chopin-28-20', bars: [1, 1], bar: 1, beats: [0, 1], chord: 'Ab', key: 'Cm' },
      { piece: 'chopin-28-20', bars: [2, 2], bar: 2, beats: [0, 1], chord: 'G7', key: 'Cm' },
      { piece: 'chopin-28-7', bars: [2, 2], bar: 2, beats: [0, 1.5], chord: 'E7', key: 'A' },
    ],
  },
  {
    level: 8,
    kind: 'progressions',
    label: 'progression',
    boxes: 3,
    seconds: 16,
    keys: ['C', 'G', 'F', 'D', 'Am', 'Em', 'Dm'],
    patterns: ['block', 'umpa', 'waltz', 'broken', 'alberti'],
    golden: [{ piece: 'bach-bwv846', bars: [0, 3], bar: 0, chord: 'C', key: 'C', progression: 'classic' }],
  },
  {
    // Renkli akorlar: symbol boxes of the chords a reader takes each for (Csus4 or Csus2, C6 or Am7).
    level: 9,
    kind: 'chords',
    label: 'symbol',
    boxes: 3,
    seconds: 10,
    chords: [
      'Csus4',
      'Csus2',
      'Gsus4',
      'Dsus2',
      'C+',
      'F+',
      'C6',
      'G6',
      'Am6',
      'Dm6',
      'Cadd9',
      'Gadd9',
      'C9',
      'G9',
      'Cmaj9',
      'Dm9',
      'C5',
      'G5',
    ],
    inversions: [0],
    staves: ['treble', 'treble', 'bass', 'grand'],
    renkli: true,
    golden: [],
  },
  {
    // Usta eserler: triads and sevenths in every inversion, and golden bars from the level's five pieces.
    level: 10,
    kind: 'chords',
    label: 'symbol',
    boxes: 4,
    seconds: 11,
    chords: ['C', 'G', 'F', 'Am', 'Dm', 'E', 'Cm', 'G7', 'D7', 'C7', 'Dm7', 'Am7', 'Cmaj7', 'Fmaj7', 'B°7', 'F#°7'],
    inversions: [0, 1, 2, 3],
    staves: ['treble', 'bass', 'grand'],
    noFifth: true,
    golden: [
      { piece: 'bach-bwv846', bars: [12, 12], bar: 12, chord: 'Dm/F' },
      { piece: 'bach-bwv846', bars: [19, 19], bar: 19, chord: 'C7' },
      { piece: 'bach-bwv846', bars: [21, 21], bar: 21, chord: 'F♯°7' },
      { piece: 'bach-bwv846', bars: [32, 32], bar: 32, chord: 'Dm7/C' },
      { piece: 'bach-bwv999', bars: [7, 7], bar: 7, chord: 'Cm7/B♭' },
      { piece: 'bach-bwv999', bars: [8, 8], bar: 8, chord: 'A♭maj7' },
      { piece: 'bach-bwv999', bars: [9, 9], bar: 9, chord: 'Cm/G' },
      { piece: 'chopin-28-20', bars: [2, 2], bar: 2, beats: [0, 1], chord: 'G7' },
      { piece: 'chopin-28-20', bars: [4, 4], bar: 4, beats: [1, 2], chord: 'A♭/C' },
      { piece: 'chopin-28-20', bars: [5, 5], bar: 5, beats: [3, 4], chord: 'G7/F' },
      { piece: 'satie-gymnopedie-1', bars: [22, 22], bar: 22, chord: 'Em7/D' },
      { piece: 'beethoven-27-2', bars: [1, 1], bar: 1, chord: 'C♯m7/B' },
      { piece: 'beethoven-27-2', bars: [2, 2], bar: 2, beats: [2, 4], chord: 'D/F♯' },
      { piece: 'beethoven-27-2', bars: [5, 5], bar: 5, chord: 'G♯7/B♯' },
    ],
  },
]

export const postDeck = (level: number): PostDeck => {
  const deck = POST_DECKS.find((d) => d.level === level)
  if (!deck) throw new Error(`No Akor Postası deck for level ${level}`)
  return deck
}

/** Who a golden envelope comes from, by the start of the piece's id: "Bach’tan mektup!". */
const SENDERS: [string, string][] = [
  ['bach-', 'Bach’tan'],
  ['beethoven-', 'Beethoven’dan'],
  ['chopin-', 'Chopin’den'],
  ['burgmuller-', 'Burgmüller’den'],
  ['tchaikovsky-', 'Çaykovski’den'],
  ['joplin-', 'Joplin’den'],
  ['satie-', 'Satie’den'],
]

export function senderOf(piece: string): string {
  const from = SENDERS.find(([prefix]) => piece.startsWith(prefix))?.[1]
  return from ? `${from} mektup!` : 'Ustadan mektup!'
}
