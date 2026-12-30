// Accompaniment patterns, written by rule and read back. The Atölye's own
// short examples in the spirit of the old piano schools: a progression in a
// key, one chord a bar, written as block chords, repeated chords, "um-pa",
// "um-pa-pa", a ragtime left hand, an Alberti bass, a broken chord, an open
// arpeggio, Bach's prelude figure or over a pedal point, with or without a
// simple tune above (whose passing notes the reader looks past). They come
// in the import format (`ScoreSource`), so the score view draws them like the
// real pieces. `classifyBar` tells the pattern of a bar back from its notes,
// for the tests: of these examples and of the bars of real pieces the lessons
// name a pattern for. Pure: the randomness is passed in.

import { chordTones, invert, movement } from '../../music/chords'
import { LETTER_SEMITONES, LETTERS, midiFrom, pitchClass } from '../../music/notes'
import { keyAccidentals, parseTonic, type SpelledNote, type Tonic } from '../../music/scales'
import { noteText } from '../etudes/drills'
import type { ParsedScore, ScoreEvent, ScoreSource } from '../etudes/score'
import { chordsOf, type HarmonyKey, keyCode, parseKey } from './harmony'
import { bassTone, type ReadChord, readChord } from './read'

export type PatternId =
  'block' | 'repeated' | 'umpa' | 'waltz' | 'ragtime' | 'alberti' | 'broken' | 'open' | 'bach' | 'pedal'

export const PATTERNS: Record<PatternId, { label: string; text: string; time: [number, number] }> = {
  block: {
    label: 'Blok akor',
    text: 'Akorun notaları birlikte basılır: koraller, ilahiler, ağır girişler.',
    time: [4, 4],
  },
  repeated: {
    label: 'Tekrarlanan akor',
    text: 'Aynı akor vuruş vuruş yeniden basılır: armoni yerinde durur, ritim akar.',
    time: [4, 4],
  },
  umpa: {
    label: 'Um-pa',
    text: 'Önce bas (um), sonra akor (pa): marşların ve polkaların sol eli.',
    time: [2, 4],
  },
  waltz: {
    label: 'Um-pa-pa',
    text: 'Üç vuruşta bir bas, iki akor: valsin sol eli.',
    time: [3, 4],
  },
  ragtime: {
    label: 'Ragtime sol eli',
    text: 'Sekizliklerle sıçrayan sol el: aşağıda bas (çoğu kez oktav), yukarıda akor.',
    time: [2, 4],
  },
  alberti: {
    label: 'Alberti bası',
    text: 'Alt, üst, orta, üst: klasik dönemin kırık akoru (Domenico Alberti’nin adıyla).',
    time: [4, 4],
  },
  broken: {
    label: 'Kırık akor',
    text: 'Akorun notaları sırayla, yukarı ve aşağı: bir dalga gibi.',
    time: [3, 4],
  },
  open: {
    label: 'Açık arpej',
    text: 'Kök, beşli, sonra bir oktav yukarıdan üçlü (1-5-10): el açık, ses geniş; romantik eşliklerin kalıbı.',
    time: [4, 4],
  },
  bach: {
    label: 'Prelüd figürü',
    text: 'Bas, iç ses ve tekrarlanan üç notalık figür: Bach’ın Do Majör Prelüdü gibi.',
    time: [4, 4],
  },
  pedal: {
    label: 'Org noktası',
    text: 'Bas aynı notada durur, üstündeki akorlar değişir.',
    time: [4, 4],
  },
}

/** What gives each pattern away. */
export const PATTERN_HINTS: Record<PatternId, string> = {
  block: 'Notalar üst üste, birlikte basılıyor.',
  repeated: 'Aynı akor her vuruşta yeniden basılıyor.',
  umpa: 'Önce tek bir bas notası, sonra akor: um-pa, um-pa.',
  waltz: 'Üç vuruş: önce bas, sonra iki kez akor.',
  ragtime: 'Sekizliklerle sıçrayan sol el: aşağıda bas ya da oktav, yukarıda akor.',
  alberti: 'Tek tek notalar: alt, üst, orta, üst.',
  broken: 'Tek tek notalar akorun içinde yukarı çıkıp iniyor.',
  open: 'Kökten beşliye, oradan bir oktav yukarıdaki üçlüye: geniş aralıklar.',
  bach: 'Sol elde tutulan bas ve iç ses, sağ elde iki kez aynı üç notalık figür.',
  pedal: 'Bas hep aynı nota, üstündeki akorlar değişiyor.',
}

/** The patterns most easily taken for each one. */
export const LOOKALIKES: Record<PatternId, PatternId[]> = {
  block: ['repeated', 'umpa'],
  repeated: ['block', 'umpa'],
  umpa: ['waltz', 'ragtime'],
  waltz: ['umpa', 'broken'],
  ragtime: ['umpa', 'waltz'],
  alberti: ['broken', 'open'],
  broken: ['alberti', 'open'],
  open: ['broken', 'alberti'],
  bach: ['broken', 'alberti'],
  pedal: ['block', 'repeated'],
}

/** Patterns that live in the left hand alone: a tune can go above them. */
export const LEFT_HAND_PATTERNS: PatternId[] = ['umpa', 'waltz', 'ragtime', 'alberti', 'broken', 'open']

export interface FigureSpec {
  key: HarmonyKey
  /** One chord a bar. Over a pedal point: the chords above the held bass. */
  chords: ReadChord[]
  pattern: PatternId
  /** A simple tune above a left-hand pattern, with passing notes between the chord tones. */
  melody?: boolean
  /** Bars left empty: the missing link to name. */
  hidden?: number[]
  /** Default: the pattern's own (`PATTERNS`). */
  time?: [number, number]
  /** Id of the score; default one made from the spec. */
  id?: string
}

export interface Figure {
  source: ScoreSource
  chords: ReadChord[]
  pattern: PatternId
  key: HarmonyKey
  /** The staves drawn: the left hand alone when nothing is above it. */
  staves: number[]
  /** The held bass of a pedal point. */
  pedal?: SpelledNote
}

// ---- Notes ------------------------------------------------------------------------------

const at = (t: Tonic, octave: number): SpelledNote => ({ ...t, octave, midi: midiFrom(t.letter, octave) + t.acc })
const up = (n: SpelledNote, octaves = 1): SpelledNote => ({
  ...n,
  octave: n.octave + octaves,
  midi: n.midi + 12 * octaves,
})

/** The tone in the lowest octave that puts it inside [low, high]. */
function within(t: Tonic, low: number, high: number): SpelledNote {
  for (let o = 0; o <= 8; o++) {
    const n = at(t, o)
    if (n.midi >= low && n.midi <= high) return n
  }
  throw new Error(`${t.letter}${t.acc} has no octave in ${low}–${high}`)
}

const tok = (notes: SpelledNote[], length: string, suffix = '') =>
  `${notes.map((n) => noteText(n)).join('+')}${suffix}/${length}`

const BAR_LENGTH: Record<number, string> = { 2: 'h', 3: 'h.', 4: 'w' }

/** The chord's tones in close position from its bass up (its inversion), in every octave inside [low, high]. */
function closeShapes(c: ReadChord, low: number, high: number, keepInversion: boolean): SpelledNote[][] {
  const size = chordTones(c.root, c.quality, 4).length
  const out: SpelledNote[][] = []
  for (let inv = 0; inv < size; inv++) {
    if (keepInversion && inv !== c.inversion) continue
    for (let o = 1; o <= 6; o++) {
      const tones = invert(chordTones(c.root, c.quality, o), inv as 0 | 1 | 2 | 3)
      if (tones[0].midi >= low && tones[tones.length - 1].midi <= high) out.push(tones)
    }
  }
  return out
}

/** A close chord inside [low, high]: the one nearest the chord before (voice leading), the first near `centre`. */
function closeChord(
  c: ReadChord,
  [low, high]: [number, number],
  prev: number[] | null,
  centre: number,
  keepInversion = false,
): SpelledNote[] {
  const shapes = closeShapes(c, low, high, keepInversion)
  if (!shapes.length) throw new Error(`No close ${c.root.letter} chord in ${low}–${high}`)
  const mean = (ns: SpelledNote[]) => ns.reduce((n, x) => n + x.midi, 0) / ns.length
  const cost = (ns: SpelledNote[]) =>
    prev
      ? movement(
          prev,
          ns.map((n) => n.midi),
        )
      : Math.abs(mean(ns) - centre)
  return [...shapes].sort((a, b) => cost(a) - cost(b))[0]
}

/** The chord's tones above a bass note, in close position going up: bass, then the next tones (cycling). */
function stackAbove(c: ReadChord, bass: SpelledNote, count: number): SpelledNote[] {
  const tones = chordTones(c.root, c.quality, 4)
  const start = tones.findIndex((t) => t.letter === bass.letter && t.acc === bass.acc)
  const out = [bass]
  for (let i = 1; out.length < count; i++) {
    const t = tones[(start + i) % tones.length]
    let n = at(t, out[out.length - 1].octave)
    while (n.midi <= out[out.length - 1].midi) n = up(n)
    out.push(n)
  }
  return out
}

// ---- Left hand and right hand bars --------------------------------------------------------

const BASS: [number, number] = [40, 52]
const LOW_BASS: [number, number] = [40, 51]
const LH_CHORD: [number, number] = [52, 67]
const RH_CHORD: [number, number] = [60, 79]

/** The chord's fifth (its third in a chord without one): the other bass note of um-pa and ragtime. */
function fifthOf(c: ReadChord): Tonic {
  const tones = chordTones(c.root, c.quality, 4)
  return { letter: tones[2].letter, acc: tones[2].acc }
}

interface Voices {
  right: string
  left: string[]
}

/** The state carried from bar to bar: the last chords, for voice leading. */
interface Carry {
  rh: number[] | null
  lh: number[] | null
}

function writeBar(c: ReadChord, pattern: PatternId, beats: number, carry: Carry, pedal: SpelledNote | null): Voices {
  const bass = within(bassTone(c), ...BASS)
  const len = BAR_LENGTH[beats]
  const remember = (key: keyof Carry, ns: SpelledNote[]) => {
    carry[key] = ns.map((n) => n.midi)
    return ns
  }
  const rhChord = () => remember('rh', closeChord(c, RH_CHORD, carry.rh, 70))
  /** The left hand's chord, clear above its bass notes. */
  const lhChord = (...basses: SpelledNote[]) => {
    const low = Math.max(LH_CHORD[0], ...basses.map((b) => b.midi + 5))
    return remember('lh', closeChord(c, [low, Math.max(LH_CHORD[1], low + 14)], carry.lh, 59))
  }
  const lhClose = (range: [number, number], centre: number) =>
    remember('lh', closeChord(c, range, carry.lh, centre, true))
  switch (pattern) {
    case 'block': {
      const left = bass.midi - 12 >= BASS[0] - 4 ? [up(bass, -1), bass] : [bass]
      return { right: tok(rhChord(), len), left: [tok(left, len)] }
    }
    case 'repeated': {
      const rh = rhChord()
      return { right: Array.from({ length: beats }, () => tok(rh, 'q')).join(' '), left: [tok([bass], len)] }
    }
    case 'umpa': {
      const alt = c.inversion ? bass : within(fifthOf(c), BASS[0] - 5, BASS[1])
      const ch = lhChord(bass, alt)
      const two = [tok([bass], 'q'), tok(ch, 'q')]
      return { right: 'R', left: [(beats === 4 ? [...two, tok([alt], 'q'), tok(ch, 'q')] : two).join(' ')] }
    }
    case 'waltz': {
      const ch = lhChord(bass)
      return { right: 'R', left: [[tok([bass], 'q'), tok(ch, 'q'), tok(ch, 'q')].join(' ')] }
    }
    case 'ragtime': {
      const low = within(bassTone(c), ...LOW_BASS)
      const alt = c.inversion ? low : within(fifthOf(c), BASS[0], BASS[1])
      const ch = lhChord(low, alt)
      // The bass in octaves where they fit the staff.
      const octave = (n: SpelledNote) => (n.midi - 12 >= 36 ? tok([up(n, -1), n], '8') : tok([n], '8'))
      return { right: 'R', left: [[octave(low), tok(ch, '8'), octave(alt), tok(ch, '8')].join(' ')] }
    }
    case 'alberti': {
      const [a, b, top] = lhClose([45, 65], 55)
      const group = [a, top, b, top].map((n) => tok([n], '8'))
      const groups = beats === 3 ? [a, top, b, top, b, top].map((n) => tok([n], '8')) : group
      return { right: 'R', left: [(beats === 4 ? [...group, ...group] : groups).join(' ')] }
    }
    case 'broken': {
      const [a, b, cc] = lhClose([43, 62], 52)
      const top = up(a)
      const order = beats === 3 ? [a, b, cc, top, cc, b] : beats === 2 ? [a, b, cc, b] : [a, b, cc, top, cc, b, a, b]
      return { right: 'R', left: [order.map((n) => tok([n], '8')).join(' ')] }
    }
    case 'open': {
      const low = within(bassTone(c), ...LOW_BASS)
      const [, , fifth] = stackAbove(c, low, 3)
      const top = up(low)
      const tenth = stackAbove(c, top, 2)[1]
      // The tenth gives the chord its colour: 1-5-8-10 in three beats, 1-5-10-5 in two or four.
      const order =
        beats === 3
          ? [low, fifth, top, tenth, top, fifth]
          : beats === 2
            ? [low, fifth, tenth, fifth]
            : [low, fifth, tenth, fifth, low, fifth, tenth, fifth]
      carry.lh = null
      return { right: 'R', left: [order.map((n) => tok([n], '8')).join(' ')] }
    }
    case 'bach': {
      const low = within(bassTone(c), 52, 63)
      const [b, tenor, x, y, z] = stackAbove(c, low, 5)
      const half = `r/8 ${[x, y, z, x, y, z].map((n) => tok([n], '16')).join(' ')}`
      const inner = `r/16 ${noteText(tenor)}~/8. ${noteText(tenor)}/q`
      return { right: `${half} ${half}`, left: [`${inner} ${inner}`, `${tok([b], 'h')} ${tok([b], 'h')}`] }
    }
    case 'pedal': {
      const ns = rhChord()
      const [a, b, cc, d] = ns
      const order = d
        ? { 4: [a, b, cc, d, cc, b, cc, b], 3: [a, b, cc, d, cc, b], 2: [a, b, cc, d] }[beats]!
        : { 4: [a, b, cc, b, a, b, cc, b], 3: [a, b, cc, b, cc, b], 2: [a, b, cc, b] }[beats]!
      return { right: order.map((n) => tok([n], '8')).join(' '), left: [tok([pedal!], len)] }
    }
  }
}

// ---- A tune above ------------------------------------------------------------------------

const VALUE_BEATS: Record<string, number> = { w: 4, 'h.': 3, h: 2, q: 1, '8': 0.5 }
const RHYTHMS: Record<number, string[][]> = {
  2: [['q', 'q'], ['h'], ['8', '8', 'q'], ['q', '8', '8']],
  3: [
    ['h', 'q'],
    ['q', 'q', 'q'],
    ['q', 'h'],
    ['q', '8', '8', 'q'],
  ],
  4: [
    ['q', 'q', 'q', 'q'],
    ['h', 'q', 'q'],
    ['q', 'q', 'h'],
    ['q', '8', '8', 'h'],
    ['h', 'h'],
  ],
}
const TUNE: [number, number] = [64, 81]

/** The scale under a bar: the key's notes, with the chord's own accidentals (the raised seventh of V in minor). */
function barScale(key: HarmonyKey, c: ReadChord): SpelledNote[] {
  const accs = keyAccidentals(parseTonic(key.tonic), key.minor ? 'natural' : 'major')
  for (const t of chordTones(c.root, c.quality, 4)) accs[t.letter] = t.acc
  const out: SpelledNote[] = []
  for (let o = 3; o <= 6; o++) for (const letter of LETTERS) out.push(at({ letter, acc: accs[letter] }, o))
  return out.filter((n) => n.midi >= TUNE[0] - 2 && n.midi <= TUNE[1] + 2).sort((a, b) => a.midi - b.midi)
}

const pickOf = <T>(items: T[], random: () => number): T => items[Math.floor(random() * items.length)]

/**
 * A bar of tune over a chord: the strong beats (and the bar's last note) are chord tones moving by small steps;
 * a note between two of them is a passing note when they are a third apart, a neighbour when they are the same.
 */
function tuneBar(
  key: HarmonyKey,
  c: ReadChord,
  beats: number,
  prev: { midi: number },
  random: () => number,
): { text: string; notes: { note: SpelledNote; beat: number; chordTone: boolean }[] } {
  const rhythm = pickOf(RHYTHMS[beats], random)
  const offsets: number[] = []
  let t = 0
  for (const v of rhythm) {
    offsets.push(t)
    t += VALUE_BEATS[v]
  }
  const scale = barScale(key, c)
  const pcs = chordTones(c.root, c.quality, 4).map((n) => pitchClass(LETTER_SEMITONES[n.letter] + n.acc))
  const isTone = (n: SpelledNote) => pcs.includes(pitchClass(n.midi))
  const tones = scale.filter((n) => isTone(n) && n.midi >= TUNE[0] && n.midi <= TUNE[1])
  const anchor = (i: number) => offsets[i] === 0 || (beats === 4 && offsets[i] === 2) || i === rhythm.length - 1
  const chosen: (SpelledNote | null)[] = rhythm.map(() => null)
  let last = prev.midi
  rhythm.forEach((_, i) => {
    if (!anchor(i)) return
    const near = [...tones].sort((a, b) => Math.abs(a.midi - last) - Math.abs(b.midi - last))
    // Mostly a step or a small leap; seldom the same note twice.
    const options = near.slice(0, 3).filter((n) => n.midi !== last || random() < 0.15)
    const n = pickOf(options.length ? options.slice(0, 2) : near.slice(0, 1), random)
    chosen[i] = n
    last = n.midi
  })
  // Between two chosen notes: passing or neighbour notes when they fit, else a chord tone.
  for (let i = 0; i < rhythm.length; i++) {
    if (chosen[i]) continue
    const from = chosen[i - 1]!
    let j = i
    while (!chosen[j]) j++
    const to = chosen[j]!
    const count = j - i
    const lo = Math.min(from.midi, to.midi)
    const hi = Math.max(from.midi, to.midi)
    const between = scale.filter((n) => n.midi > lo && n.midi < hi)
    const fill =
      between.length === count
        ? from.midi < to.midi
          ? between
          : [...between].reverse()
        : count === 1 && from.midi === to.midi
          ? [scale[scale.findIndex((n) => n.midi === from.midi) + (random() < 0.5 ? 1 : -1)]].filter(Boolean)
          : []
    for (let k = 0; k < count; k++) {
      const n =
        fill[k] ??
        [...tones].sort(
          (a, b) => Math.abs(a.midi - (from.midi + to.midi) / 2) - Math.abs(b.midi - (from.midi + to.midi) / 2),
        )[0]
      chosen[i + k] = n
    }
    i = j
  }
  prev.midi = last
  const notes = chosen.map((n, i) => ({ note: n!, beat: offsets[i], chordTone: isTone(n!) }))
  return { text: notes.map((n, i) => tok([n.note], rhythm[i])).join(' '), notes }
}

// ---- The figure ------------------------------------------------------------------------------

/** A repeatable random source (mulberry32): the same picture on a card every time. */
export function seededRandom(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** A figure as a card's picture names it: a key, numerals, a pattern (written the same way every time). */
export interface FigureArt {
  key: string
  numerals: string[]
  pattern: PatternId
  melody?: boolean
  hidden?: number[]
  time?: [number, number]
  seed?: number
}

export const figureOf = (art: FigureArt): Figure => {
  const key = parseKey(art.key)
  return writeFigure(
    {
      key,
      chords: chordsOf(key, art.numerals),
      pattern: art.pattern,
      melody: art.melody,
      hidden: art.hidden,
      time: art.time,
      id: `kalip-${art.pattern}-${art.key}-${art.numerals.join('.')}-${art.seed ?? 1}`,
    },
    seededRandom(art.seed ?? 1),
  )
}

let figureCount = 0

/** An accompaniment written by rule: a score of `chords.length` bars. */
export function writeFigure(spec: FigureSpec, random: () => number = Math.random): Figure {
  if (
    ['alberti', 'broken', 'open'].includes(spec.pattern) &&
    spec.chords.some((c) => chordTones(c.root, c.quality, 4).length > 3)
  )
    throw new Error(`${spec.pattern} is written with triads only`)
  const time = spec.time ?? PATTERNS[spec.pattern].time
  const beats = (time[0] * 4) / time[1]
  const carry: Carry = { rh: null, lh: null }
  const pedal = spec.pattern === 'pedal' ? within(parseTonic(spec.key.tonic), ...BASS) : null
  const hidden = new Set(spec.hidden ?? [])
  const tune = spec.melody && LEFT_HAND_PATTERNS.includes(spec.pattern)
  const prev = { midi: 72 }
  const right: string[] = []
  const left: string[][] = [[], []]
  spec.chords.forEach((c, i) => {
    const bar = writeBar(c, spec.pattern, beats, carry, pedal)
    const tied = pedal && i < spec.chords.length - 1 && !hidden.has(i + 1)
    if (hidden.has(i)) {
      right.push('R')
      left[0].push('R')
      left[1].push('R')
      return
    }
    right.push(tune ? tuneBar(spec.key, c, beats, prev, random).text : bar.right)
    left[0].push(tied ? `${noteText(pedal)}~/${BAR_LENGTH[beats]}` : bar.left[0])
    left[1].push(bar.left[1] ?? `s/${BAR_LENGTH[beats]}`)
  })
  const twoVoices = spec.pattern === 'bach'
  const rightHand = right.some((r) => r !== 'R')
  const id = spec.id ?? `kalip-${spec.pattern}-${keyCode(spec.key).toLowerCase()}-${++figureCount}`
  return {
    source: {
      id,
      mutopia: null,
      title: null,
      composer: null,
      opus: null,
      source: 'Dijital Piyano Öğretmeni, kuralla yazılmış eşlik örneği',
      typesetter: null,
      licence: 'Public Domain',
      time,
      key: keyCode(spec.key),
      pickup: 0,
      bars: spec.chords.length,
      staves: [
        { clef: 'treble', voices: [right] },
        { clef: 'bass', voices: twoVoices ? [left[0], left[1]] : [left[0]] },
      ],
    },
    chords: spec.chords,
    pattern: spec.pattern,
    key: spec.key,
    staves: rightHand ? [0, 1] : [1],
    ...(pedal && { pedal }),
  }
}

// ---- Reading a bar's pattern back ------------------------------------------------------------

interface Onset {
  beat: number
  midis: number[]
}

/** The notes struck in a bar (tied ones are not struck again), by onset. */
function onsets(score: ParsedScore, bar: number, staves: number[]): Onset[] {
  const map = new Map<number, Set<number>>()
  for (const s of staves)
    for (const lane of score.staves[s].lanes)
      for (const e of lane[bar] ?? []) {
        if (e.kind !== 'notes') continue
        const struck = e.notes.filter((n) => n.head === n.id)
        if (!struck.length) continue
        const set = map.get(e.beat) ?? new Set<number>()
        for (const n of struck) set.add(n.midi)
        map.set(e.beat, set)
      }
  return [...map.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([beat, set]) => ({ beat, midis: [...set].sort((a, b) => a - b) }))
}

const isOctave = (ms: number[]) => ms.length === 2 && ms[1] - ms[0] === 12
const isBass = (o: Onset) => o.midis.length === 1 || isOctave(o.midis)
const same = (a: number[], b: number[]) => a.length === b.length && a.every((m, i) => m === b[i])

/** The pattern of one staff's (or both staves') notes in a bar, or null when they make none. */
function patternOf(os: Onset[], beatsPerBar: number): PatternId | null {
  if (!os.length) return null
  // A bass (one note or an octave) and then chords above it: um-pa, um-pa-pa, ragtime.
  const [first, ...rest] = os
  if (isBass(first) && rest.some((o) => !isBass(o))) {
    // The chords sit above the bass (a third at least: Joplin's C bass under E-G-C).
    const low = first.midis[0]
    const chordsAbove = rest.filter((o) => !isBass(o)).every((o) => o.midis[0] - low >= 3)
    if (!chordsAbove) return null
    if (beatsPerBar === 3) return 'waltz'
    const gap = Math.min(...os.slice(1).map((o, i) => o.beat - os[i].beat))
    return gap <= 0.5 + 1e-9 ? 'ragtime' : 'umpa'
  }
  // Only chords (or octaves): struck again and again, or moving from chord to chord.
  if (os.every((o) => o.midis.length >= 2)) {
    if (os.length === 1) return 'block'
    const again = os.slice(1).filter((o, i) => same(o.midis, os[i].midis)).length
    return again * 3 >= (os.length - 1) * 2 ? 'repeated' : 'block'
  }
  if (os.length === 1) return null
  if (os.every((o) => o.midis.length === 1) && os.length >= 3) {
    const m = os.map((o) => o.midis[0])
    const groups = Math.floor(m.length / 4)
    let alberti = groups > 0
    for (let g = 0; g < groups && alberti; g++) {
      const [a, b, c, d] = m.slice(g * 4, g * 4 + 4)
      alberti = b === d && a < c && c < b
    }
    if (alberti) return 'alberti'
    const span = Math.max(...m) - Math.min(...m)
    if (m[1] - m[0] >= 7 && m[0] === Math.min(...m) && span >= 12) return 'open'
    return 'broken'
  }
  return null
}

/** A bar's notes, all staves. */
function barNotes(score: ParsedScore, bar: number): SpelledNote[] {
  const notes: SpelledNote[] = []
  for (const st of score.staves)
    for (const lane of st.lanes) for (const e of lane[bar] ?? []) if (e.kind === 'notes') notes.push(...e.notes)
  return notes
}

/** The root of the chord a bar's notes make above its lowest note (a pedal point's chord), or null. */
function rootAbove(score: ParsedScore, bar: number): string | null {
  const notes = barNotes(score, bar)
  if (!notes.length) return null
  const low = Math.min(...notes.map((n) => n.midi))
  const read = readChord(notes.filter((n) => n.midi !== low))
  return read ? `${read.root.letter}${read.root.acc}` : null
}

/** The lowest note sounding at a bar's first beat, and whether it was struck there or held over. */
function bassAtStart(score: ParsedScore, bar: number): { midi: number; held: boolean } | null {
  const start = score.bars[bar].beat
  let best: { midi: number; held: boolean } | null = null
  for (const lane of score.staves[score.staves.length - 1].lanes)
    for (const e of (lane[bar] ?? []) as ScoreEvent[])
      if (e.kind === 'notes' && e.beat <= start + 1e-9)
        for (const n of e.notes)
          if (!best || n.midi < best.midi)
            best = { midi: n.midi, held: n.head !== n.id || e.beats >= score.bars[bar].beats }
  return best
}

/** The bass at a bar's start when no note of the bar goes below it: a held or struck pedal. */
function pedalBass(score: ParsedScore, bar: number): number | null {
  const here = bassAtStart(score, bar)
  if (!here) return null
  return barNotes(score, bar).every((n) => n.midi >= here.midi) ? here.midi : null
}

/**
 * A pedal point: the same bass at the start of this bar and a neighbouring one, the lowest note of both,
 * under chords with other roots (a bass that walks away and back, or a seventh added, is none).
 */
function onPedal(score: ParsedScore, bar: number): boolean {
  const here = pedalBass(score, bar)
  const root = rootAbove(score, bar)
  if (here === null || !root) return false
  return [bar - 1, bar + 1].some((b) => {
    if (b < 0 || b >= score.bars.length) return false
    const other = rootAbove(score, b)
    return pedalBass(score, b) === here && !!other && other !== root
  })
}

/** The accompaniment pattern of a bar, read from its notes. */
export function classifyBar(score: ParsedScore, bar: number): PatternId | null {
  const lower = score.staves.length - 1
  const beatsPerBar = score.bars[bar].beats
  // Bach's figure: two voices in the left hand under a run of sixteenths.
  const upper = onsets(score, bar, [0])
  const leftLanes = score.staves[lower].lanes.filter((l) => (l[bar] ?? []).some((e) => e.kind === 'notes'))
  if (leftLanes.length >= 2 && upper.length >= 6 && upper.every((o) => o.midis.length === 1)) {
    const gaps = upper.slice(1).map((o, i) => o.beat - upper[i].beat)
    if (gaps.every((g) => g <= 0.25 + 1e-9 || g === 0.75)) return 'bach'
  }
  if (onPedal(score, bar)) return 'pedal'
  return (
    patternOf(onsets(score, bar, [lower]), beatsPerBar) ??
    patternOf(
      onsets(
        score,
        bar,
        score.staves.map((_, i) => i),
      ),
      beatsPerBar,
    ) ??
    patternOf(upper, beatsPerBar)
  )
}
