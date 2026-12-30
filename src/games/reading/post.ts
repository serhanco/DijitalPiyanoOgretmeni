// Akor Postası: Notiş sorts the post. Envelopes come along the belt one at a
// time, a chord on each stamp, written the way the level reads chords (root
// position, inversions, arpeggios, accompaniment patterns, sevenths, degrees
// in a key, four bars of a progression); the boxes at the counter carry
// names. Tap the right box (or press the chord's root on the keyboard) before
// the envelope reaches the end of the belt, or it falls among the lost
// letters and a heart goes. Every few envelopes the boxes change (a new
// shift); a run of right answers speeds the belt up; in every other shift a
// golden envelope brings a bar of a real piece ("Bach’tan mektup!"). Hızlı
// Okuma: as many chords as can be read in sixty seconds, one try each. The
// report is the Atölye's own. Pure: time and randomness are passed in.

import { chordTones, type Inversion, TRIAD_OF } from '../../music/chords'
import { LETTER_SEMITONES, pitchClass } from '../../music/notes'
import type { SoundPart } from '../../audio/earSound'
import type { CategoryStat, SessionSummary } from '../noteHunter/summary'
import type { ChoiceQuestion, Illustration, QuestionRecord, TheorySpec } from '../theory/quiz'
import { voice, withoutFifth } from './build'
import { excerptQuestion, pieceScore } from './excerpts'
import {
  figureDegreeQuestion,
  figureNameQuestion,
  figureProgressionQuestion,
  PROGRESSIONS_OF,
  TRIADS_ONLY,
} from './figures'
import {
  chordsOf,
  degreeOf,
  findProgression,
  type HarmonyKey,
  keyText,
  numeralChord,
  numeralOf,
  parseKey,
  type Progression,
} from './harmony'
import type { Ask, ReadMeta, Trap } from './meta'
import { type PatternId, writeFigure } from './patterns'
import { type GoldenExcerpt, type PostDeck, senderOf } from './postDecks'
import { colourKin, isColour } from './colour'
import { ASK_LABELS, bassAsRoot, nameQuestion, otherColour, sharingTwo, symbolQuestion, wrongChords } from './questions'
import { letterSymbol, parseSymbol, type ReadChord, readName } from './read'
import { summarizeReading } from './report'
import type { FigureStep } from './spec'

export type PostMode = 'round' | 'endless' | 'sprint'

/** Envelopes in a lesson's round, in a shift (one set of boxes), and the hearts. */
export const ROUND_LENGTH = 15
export const SHIFT_SIZE = 5
export const POST_HEARTS = 3
/** Hızlı Okuma's minute. */
export const SPRINT_MS = 60_000
/** Each right answer in a row makes the belt this much faster, up to SPEED_RUNS of them. */
const SPEED_STEP = 0.05
const SPEED_RUNS = 12
/** A golden envelope (a bar of a real piece) gets more time, and is worth more. */
const GOLDEN_SLOW = 1.5
export const GOLDEN_POINTS = 3
/** A wrong box sends the envelope this share of its time further along the belt. */
const WRONG_PUSH = 0.25
/** Pauses before the next envelope: after a delivery, a lost letter, a new shift; in Hızlı Okuma. */
const DELIVER_MS = 700
const LOST_MS = 900
const SHIFT_MS = 1200
const SPRINT_RIGHT_MS = 250
const SPRINT_WRONG_MS = 800
/** A lost letter's mark in the records (where a wrong box index would be). */
export const LOST = -1

/** A box at the counter. */
export interface PostBox {
  label: string
  /** Chord decks: the chord its envelopes carry. */
  chord?: ReadChord
  /** Degree decks: the numeral. */
  numeral?: string
  /** Progression decks: the progression. */
  progression?: Progression
  /** The root's pitch class, to answer on the keyboard; null where another box has the same root (or none). */
  root: number | null
}

/** A set of boxes, kept for SHIFT_SIZE envelopes. */
export interface Shift {
  boxes: PostBox[]
  /** Degree, progression and pattern shifts: the key the envelopes are written in. */
  key?: HarmonyKey
  /** Shown on the post office's sign: "Sol Majör". */
  sign?: string
  /** The shift's golden envelope: its bar, its box and its place in the shift. */
  golden?: { excerpt: GoldenExcerpt; box: number; at: number }
}

export interface Envelope {
  index: number
  /** The right box. */
  box: number
  /** What the stamp shows: chords on a staff, or bars of an accompaniment or of a piece. */
  stamp: Illustration
  /** Why the right box is right: shown when the envelope was missed. */
  explain: string
  read: ReadMeta
  /** The chord as it sounds once delivered. */
  sound?: SoundPart[]
  /** A bar of a real piece: who it comes from. */
  golden?: string
  /** By box: why that wrong box tempts. */
  traps: Partial<Record<number, Trap>>
  /** The boxes' labels when it came (the report's options). */
  labels: string[]
}

export type PostEvent =
  | { type: 'shift'; shift: Shift }
  | { type: 'arrive'; envelope: Envelope }
  | { type: 'lost'; envelope: Envelope }
  | { type: 'over' }

export type PostAnswer = 'right' | 'wrong' | 'ignored'

export interface PostOptions {
  mode: PostMode
  /** A round: envelopes in all. */
  length?: number
  hearts?: number
  random?: () => number
}

const pick = <T>(items: T[], random: () => number): T => items[Math.floor(random() * items.length)]
function shuffle<T>(items: T[], random: () => number): T[] {
  const out = [...items]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}
const pcOf = (t: { letter: ReadChord['root']['letter']; acc: number }) => pitchClass(LETTER_SEMITONES[t.letter] + t.acc)
const sizeOf = (c: Pick<ReadChord, 'root' | 'quality'>) => chordTones(c.root, c.quality, 4).length

/** The degrees a box may name: the key's common triads (the diminished ones and the minor VII left out). */
const DEGREE_BOXES = { major: ['I', 'ii', 'iii', 'IV', 'V', 'vi'], minor: ['i', 'III', 'iv', 'V', 'VI'] }

/** The roots' pitch classes, kept only where no other box shares them. */
function withRoots(boxes: Omit<PostBox, 'root'>[], rootOf: (b: Omit<PostBox, 'root'>) => number | null): PostBox[] {
  const roots = boxes.map(rootOf)
  return boxes.map((b, i) => ({
    ...b,
    root: roots[i] !== null && roots.filter((r) => r === roots[i]).length === 1 ? roots[i] : null,
  }))
}

/** A chord drawn from a deck's pool, in one of its inversions (one the chord has). */
function drawChord(deck: Extract<PostDeck, { kind: 'chords' }>, random: () => number): ReadChord {
  const chord = parseSymbol(pick(deck.chords, random))
  const inversion = pick(deck.inversions, random)
  return { ...chord, inversion: (inversion < sizeOf(chord) ? inversion : 0) as Inversion }
}

/** The chords a symbol box set is made of: other inversions, the lowest note read as root, the other colour. */
function symbolKin(c: ReadChord, random: () => number): ReadChord[] {
  if (isColour(c.quality)) return colourKin(c).map((k) => k.chord)
  const size = sizeOf(c)
  const inversions = shuffle(
    Array.from({ length: size }, (_, i) => i as Inversion).filter((i) => i !== c.inversion),
    random,
  ).map((inversion) => ({ ...c, inversion }))
  return [
    ...(c.inversion ? [bassAsRoot(c)] : []),
    ...inversions.slice(0, 1),
    otherColour(c),
    ...(size === 4 ? [{ ...c, quality: TRIAD_OF[c.quality], inversion: 0 as Inversion }] : []),
    ...inversions.slice(1),
  ]
}

/** A shift of chord boxes around a first chord: the chords a reader takes it for. */
function chordShift(deck: Extract<PostDeck, { kind: 'chords' }>, random: () => number, lead?: ReadChord): Shift {
  const first = lead ?? drawChord(deck, random)
  const label = (c: ReadChord) => (deck.label === 'symbol' ? letterSymbol(c) : readName(c))
  const kin =
    deck.label === 'symbol'
      ? symbolKin(first, random)
      : wrongChords(first, 6, random, deck.renkli ? 'renkli' : 'colour').map((w) => w.chord)
  // Fillers from the deck's own pool when the tempting ones run short.
  const fill = Array.from({ length: 12 }, () => drawChord(deck, random))
  const chords: ReadChord[] = [first]
  for (const c of [...kin, ...fill]) {
    if (chords.length >= deck.boxes) break
    if (!chords.some((x) => label(x) === label(c))) chords.push(deck.label === 'symbol' ? c : { ...c, inversion: 0 })
  }
  const boxes = withRoots(
    shuffle(chords, random).map((chord) => ({ label: label(chord), chord })),
    (b) => pcOf(b.chord!.root),
  )
  return { boxes }
}

/** The key a golden bar is read in: its own (degree decks) or its piece's. */
const goldenKey = (ex: GoldenExcerpt): HarmonyKey => parseKey(ex.key ?? pieceScore(ex.piece).source.key)

/** A shift of chord-name boxes for one-bar accompaniment patterns in a key. */
function figureShift(
  deck: Extract<PostDeck, { kind: 'figures' }>,
  random: () => number,
  golden?: GoldenExcerpt,
): Shift {
  const key = golden ? goldenKey(golden) : parseKey(pick(deck.keys, random))
  const lead = golden ? { ...parseSymbol(golden.chord), inversion: 0 as Inversion } : undefined
  const diatonic = chordsOf(key, DEGREE_BOXES[key.minor ? 'minor' : 'major'])
  const chords = lead ? [lead] : []
  for (const c of shuffle(diatonic, random)) {
    if (chords.length >= deck.boxes) break
    if (!chords.some((x) => readName(x) === readName(c))) chords.push(c)
  }
  const boxes = withRoots(
    shuffle(chords, random).map((chord) => ({ label: readName(chord), chord })),
    (b) => pcOf(b.chord!.root),
  )
  return { boxes, key, sign: keyText(key) }
}

/** A shift of degree boxes in a key: the neighbours of one degree first (a step off is the usual slip). */
function degreeShift(
  deck: Extract<PostDeck, { kind: 'degrees' }>,
  random: () => number,
  golden?: GoldenExcerpt,
): Shift {
  const key = golden ? goldenKey(golden) : parseKey(pick(deck.keys, random))
  const list = DEGREE_BOXES[key.minor ? 'minor' : 'major']
  const lead = golden ? numeralOf(parseSymbol(golden.chord), key) : pick(list, random)
  if (!lead) throw new Error(`${golden!.chord} is not a chord of ${keyText(key)}`)
  // A seventh's own triad would be the same box.
  const others = list.filter((n) => n !== lead && n !== lead.replace('7', ''))
  const near = others.filter((n) => Math.abs(degreeOf(n) - degreeOf(lead)) === 1)
  const numerals = [lead, ...shuffle(near, random).slice(0, 2)]
  for (const n of shuffle(others, random)) if (numerals.length < deck.boxes && !numerals.includes(n)) numerals.push(n)
  const boxes = withRoots(
    numerals
      .sort((a, b) => degreeOf(a) - degreeOf(b))
      .map((numeral) => ({ label: numeral, numeral, chord: numeralChord(key, numeral) })),
    (b) => pcOf(b.chord!.root),
  )
  return { boxes, key, sign: keyText(key) }
}

/** A shift of progression boxes in a key: named four-bar progressions of its mode. */
function progressionShift(
  deck: Extract<PostDeck, { kind: 'progressions' }>,
  random: () => number,
  golden?: GoldenExcerpt,
): Shift {
  const lead = golden?.progression ? findProgression(golden.progression) : undefined
  const minor = lead ? !!lead.minor : random() < 0.35
  const keys = deck.keys.map(parseKey).filter((k) => k.minor === minor)
  const key = golden ? goldenKey(golden) : pick(keys.length ? keys : deck.keys.map(parseKey), random)
  const all = PROGRESSIONS_OF(minor).filter((p) => p.numerals.length === 4)
  const chosen = lead ? [lead] : []
  for (const p of shuffle(all, random)) if (chosen.length < deck.boxes && !chosen.includes(p)) chosen.push(p)
  const boxes = shuffle(chosen, random).map((progression) => ({ label: progression.name, progression, root: null }))
  return { boxes, key, sign: keyText(key) }
}

export function makeShift(deck: PostDeck, random: () => number, golden?: GoldenExcerpt): Shift {
  switch (deck.kind) {
    case 'chords':
      return chordShift(deck, random, golden && parseSymbol(golden.chord))
    case 'figures':
      return figureShift(deck, random, golden)
    case 'degrees':
      return degreeShift(deck, random, golden)
    case 'progressions':
      return progressionShift(deck, random, golden)
  }
}

/** The box a golden bar belongs in. */
function goldenBox(deck: PostDeck, shift: Shift, ex: GoldenExcerpt): number {
  const chord = parseSymbol(ex.chord)
  const i = shift.boxes.findIndex((b) =>
    deck.label === 'progression'
      ? b.progression?.id === ex.progression
      : deck.label === 'degree'
        ? b.numeral === numeralOf(chord, shift.key!)
        : deck.label === 'symbol'
          ? b.label === letterSymbol(chord)
          : b.label === readName(chord),
  )
  if (i < 0) throw new Error(`No box for the golden ${ex.piece} bar ${ex.bar}`)
  return i
}

/** Why a wrong box tempts a reader of the right one. */
function trapOf(deck: PostDeck, right: ReadChord | undefined, box: PostBox, rightBox: PostBox): Trap | undefined {
  if (deck.label === 'progression') return undefined
  if (deck.label === 'degree')
    return Math.abs(degreeOf(box.numeral!) - degreeOf(rightBox.numeral!)) === 1 ? 'degree' : undefined
  const b = box.chord
  if (!right || !b) return undefined
  const sameRoot = right.root.letter === b.root.letter && right.root.acc === b.root.acc
  if (sameRoot && right.quality === b.quality) return 'inversion'
  if (isColour(right.quality) || isColour(b.quality)) {
    const kin = colourKin({ ...right, inversion: 0 }).find((k) => readName(k.chord) === readName(b))
    if (kin) return kin.trap
  }
  if (sameRoot && sizeOf(right) === 4 && TRIAD_OF[right.quality] === b.quality) return 'triad'
  if (sameRoot) return 'colour'
  if (right.inversion && readName(bassAsRoot(right)) === readName(b)) return 'bass'
  if (sharingTwo(right).some((s) => readName(s) === readName(b))) return 'shared'
  return undefined
}

/** A pattern that can carry the chords: Alberti, broken and open chords take triads only. */
function patternFor(patterns: PatternId[], chords: ReadChord[], random: () => number): PatternId {
  const wanted = pick(patterns, random)
  if (!TRIADS_ONLY.includes(wanted) || chords.every((c) => sizeOf(c) === 3)) return wanted
  return chords.length === 1 ? 'block' : 'umpa'
}

const DEGREE_STEP: FigureStep = { ask: ['degree'], patterns: [], keys: [], count: 1 }

/** The question an envelope is written as (its options are the boxes, so only its picture and reading are kept). */
function ruleQuestion(deck: PostDeck, shift: Shift, box: PostBox, random: () => number): ChoiceQuestion {
  switch (deck.kind) {
    case 'chords': {
      // A chord-name box takes its chord in any of the deck's inversions; a symbol box only in its own.
      const drawn = pick(deck.inversions, random)
      const chord =
        deck.label === 'name' && drawn < sizeOf(box.chord!)
          ? { ...box.chord!, inversion: drawn as Inversion }
          : box.chord!
      const shape = deck.shapes ? pick(deck.shapes, random) : null
      const written = voice(chord, pick(deck.staves, random), shape, random)
      // Only a dominant seventh loses its fifth: the diminished and half-diminished ones need theirs.
      const v = deck.noFifth && chord.quality === 'dom7' && random() < 0.4 ? withoutFifth(written) : written
      const q =
        deck.label === 'symbol'
          ? symbolQuestion(v, random, deck.renkli ? 'renkli' : 'colour')
          : nameQuestion(v, random, 3, deck.renkli ? 'renkli' : 'colour')
      if (deck.renkli && q.read) q.read = { ...q.read, sixths: true }
      return q
    }
    case 'figures': {
      const chords = [box.chord!]
      const fig = writeFigure({ key: shift.key!, chords, pattern: patternFor(deck.patterns, chords, random) }, random)
      return figureNameQuestion(fig, 0, random)
    }
    case 'degrees': {
      const chords = [numeralChord(shift.key!, box.numeral!)]
      const fig = writeFigure({ key: shift.key!, chords, pattern: patternFor(deck.patterns, chords, random) }, random)
      return figureDegreeQuestion(fig, box.numeral!, DEGREE_STEP, random)
    }
    case 'progressions': {
      const p = box.progression!
      const chords = chordsOf(shift.key!, p.numerals)
      const fig = writeFigure({ key: shift.key!, chords, pattern: patternFor(deck.patterns, chords, random) }, random)
      return figureProgressionQuestion(fig, p, [], random)
    }
  }
}

const GOLDEN_ASK: Record<PostDeck['label'], 'name' | 'symbol' | 'degree' | 'progression'> = {
  name: 'name',
  symbol: 'symbol',
  degree: 'degree',
  progression: 'progression',
}

/** One envelope for a box of the shift: written by rule, or the shift's golden bar. */
export function writeEnvelope(
  deck: PostDeck,
  shift: Shift,
  box: number,
  index: number,
  random: () => number,
  golden?: GoldenExcerpt,
): Envelope {
  const q = golden
    ? excerptQuestion({ ...golden, ask: GOLDEN_ASK[deck.label] }, random)
    : ruleQuestion(deck, shift, shift.boxes[box], random)
  const read: ReadMeta = { ...q.read!, ask: GOLDEN_ASK[deck.label] as Ask }
  const traps: Partial<Record<number, Trap>> = {}
  shift.boxes.forEach((b, i) => {
    const t = i === box ? undefined : trapOf(deck, read.chord, b, shift.boxes[box])
    if (t) traps[i] = t
  })
  return {
    index,
    box,
    stamp: q.art!,
    explain: q.explain,
    read: { ...read, traps },
    sound: q.solvedSound,
    ...(golden && { golden: senderOf(golden.piece) }),
    traps,
    labels: shift.boxes.map((b) => b.label),
  }
}

export interface PostRecord extends QuestionRecord {
  lost?: boolean
  golden?: boolean
}

export class PostGame {
  readonly deck: PostDeck
  readonly mode: PostMode
  readonly length: number
  readonly envelopes: Envelope[] = []
  readonly records: PostRecord[] = []
  shift: Shift | null = null
  /** The envelope on the belt (null between envelopes). */
  current: Envelope | null = null
  hearts: number
  score = 0
  /** Right answers in a row, and the longest run. */
  streak = 0
  bestStreak = 0
  /** Envelopes put in the right box (Hızlı Okuma: the chords read). */
  delivered = 0
  lost = 0
  over = false
  /** How long the envelope on the belt has, and when it came. */
  windowMs = 0
  private arrivedAt = 0
  private nextAt = 0
  private endsAt = Infinity
  private inShift = 0
  private shifts = 0
  private order: number[] = []
  private readonly random: () => number

  constructor(
    deck: PostDeck,
    { mode, length = ROUND_LENGTH, hearts = POST_HEARTS, random = Math.random }: PostOptions,
  ) {
    this.deck = deck
    this.mode = mode
    this.length = mode === 'round' ? length : Infinity
    this.hearts = mode === 'sprint' ? Infinity : hearts
    this.random = random
  }

  start(now: number): PostEvent[] {
    this.nextAt = now
    if (this.mode === 'sprint') this.endsAt = now + SPRINT_MS
    return this.tick(now)
  }

  /** How far along the belt the envelope is: 0 as it comes, 1 when it falls (no belt in Hızlı Okuma). */
  progress(now: number): number {
    if (!this.current || this.mode === 'sprint') return 0
    return Math.min(1, Math.max(0, (now - this.arrivedAt) / this.windowMs))
  }

  /** Hızlı Okuma: the minute's time left. */
  timeLeft(now: number): number {
    return this.mode === 'sprint' ? Math.max(0, this.endsAt - now) : Infinity
  }

  /** Points a right first answer to the current envelope is worth. */
  private worth(e: Envelope): number {
    return e.golden ? GOLDEN_POINTS : 1
  }

  tick(now: number): PostEvent[] {
    if (this.over) return []
    const events: PostEvent[] = []
    if (this.mode === 'sprint' && now >= this.endsAt) {
      // The envelope on the counter when the minute ends was not read: it is left out.
      if (this.current) {
        this.envelopes.pop()
        this.records.pop()
        this.current = null
      }
      return this.finish(events)
    }
    if (this.current && this.mode !== 'sprint' && now - this.arrivedAt >= this.windowMs) {
      const envelope = this.current
      const record = this.records[this.records.length - 1]
      record.wrong.push(LOST)
      record.lost = true
      this.lost++
      this.hearts--
      this.streak = 0
      this.current = null
      this.nextAt = now + LOST_MS
      events.push({ type: 'lost', envelope })
      if (this.hearts <= 0) return this.finish(events)
    }
    if (!this.current && now >= this.nextAt) {
      if (this.envelopes.length >= this.length) return this.finish(events)
      if (this.inShift === 0) {
        this.newShift()
        events.push({ type: 'shift', shift: this.shift! })
        // The first shift starts at once; a new one gives a moment to read the new boxes.
        if (this.shifts > 1) {
          this.nextAt = now + SHIFT_MS
          return events
        }
      }
      events.push({ type: 'arrive', envelope: this.arrive(now) })
    }
    return events
  }

  private finish(events: PostEvent[]): PostEvent[] {
    this.over = true
    this.current = null
    events.push({ type: 'over' })
    return events
  }

  private newShift() {
    const golden =
      this.mode !== 'sprint' && this.shifts % 2 === 1 && this.deck.golden.length
        ? pick(this.deck.golden, this.random)
        : undefined
    const shift = makeShift(this.deck, this.random, golden)
    if (golden)
      shift.golden = {
        excerpt: golden,
        box: goldenBox(this.deck, shift, golden),
        at: 1 + Math.floor(this.random() * (SHIFT_SIZE - 1)),
      }
    this.shift = shift
    this.shifts++
    this.inShift = SHIFT_SIZE
    this.order = []
  }

  /** The next box: every box in turn in a shuffled order, never the same twice in a row. */
  private nextBox(): number {
    const boxes = this.shift!.boxes.length
    const last = this.envelopes.length ? this.envelopes[this.envelopes.length - 1].box : -1
    if (!this.order.length) {
      this.order = shuffle(
        Array.from({ length: boxes }, (_, i) => i),
        this.random,
      )
      if (this.order[0] === last && boxes > 1) this.order.push(this.order.shift()!)
    }
    return this.order.shift()!
  }

  private arrive(now: number): Envelope {
    const shift = this.shift!
    const place = SHIFT_SIZE - this.inShift
    const golden = shift.golden && shift.golden.at === place ? shift.golden : undefined
    const box = golden ? golden.box : this.nextBox()
    const envelope = writeEnvelope(this.deck, shift, box, this.envelopes.length, this.random, golden?.excerpt)
    this.envelopes.push(envelope)
    this.records.push({ topic: envelope.read.ask, wrong: [], ms: null, ...(golden && { golden: true }) })
    this.inShift--
    this.current = envelope
    this.arrivedAt = now
    const speed = 1 + SPEED_STEP * Math.min(this.streak, SPEED_RUNS)
    this.windowMs = (this.deck.seconds * 1000 * (golden ? GOLDEN_SLOW : 1)) / speed
    return envelope
  }

  /** A box tapped. */
  choose(box: number, now: number): PostAnswer {
    const e = this.current
    if (!e || this.over) return 'ignored'
    const record = this.records[this.records.length - 1]
    if (record.wrong.includes(box)) return 'ignored'
    record.ms ??= now - this.arrivedAt
    if (box === e.box) {
      if (!record.wrong.length) {
        this.score += this.worth(e)
        this.streak++
        this.bestStreak = Math.max(this.bestStreak, this.streak)
      }
      this.delivered++
      this.current = null
      this.nextAt = now + (this.mode === 'sprint' ? SPRINT_RIGHT_MS : DELIVER_MS)
      return 'right'
    }
    record.wrong.push(box)
    this.streak = 0
    if (this.mode === 'sprint') {
      // One try a chord: the right box lights up, and the next envelope comes.
      this.current = null
      this.nextAt = now + SPRINT_WRONG_MS
    } else this.arrivedAt -= WRONG_PUSH * this.windowMs
    return 'wrong'
  }

  /** The box a key answers: the one whose chord has that root, when no other box shares it. */
  keyBox(midi: number): number | null {
    const i = this.shift?.boxes.findIndex((b) => b.root === pitchClass(midi)) ?? -1
    return i >= 0 ? i : null
  }

  /** The game so far as a quiz, for the report: each envelope a question whose options were the boxes. */
  asQuiz(): TheorySpec {
    const questions: ChoiceQuestion[] = this.envelopes.map((e) => ({
      type: 'choice',
      topic: e.read.ask,
      prompt: '',
      art: e.stamp,
      options: e.labels,
      answer: e.box,
      explain: e.explain,
      read: e.read,
    }))
    const topics = Object.fromEntries([...new Set(questions.map((q) => q.topic))].map((t) => [t, ASK_LABELS[t as Ask]]))
    return { cards: [], questions, topics }
  }
}

export interface PostSummary {
  mode: PostMode
  level: number
  /** Envelopes put in the right box, the ones lost, the right first answers. */
  delivered: number
  lost: number
  firstTry: number
  bestStreak: number
  score: number
  golden: { shown: number; caught: number }
}

/** The end of a game: the Atölye's report (topics, traps, reading time) and the post's own numbers. */
export function summarizePost(game: PostGame): SessionSummary {
  const spec = game.asQuiz()
  const report = summarizeReading(spec, game.records)
  const golden = game.records.filter((r) => r.golden)
  const caught = golden.filter((r) => !r.wrong.length).length
  const failed = game.mode === 'round' && game.hearts <= 0
  const total = game.records.length
  const firstTry = game.records.filter((r) => !r.wrong.length).length
  const weak = [...report.perCategory]
    .filter((c: CategoryStat) => c.shown >= 2 && c.accuracy < 1)
    .sort((a, b) => a.accuracy - b.accuracy)[0]
  const trap = report.reading?.traps[0]
  const tip = trap ? ` İpucu: ${trap.tip}` : ''
  const weakText = weak ? ` En çok “${weak.label}” zorladı (%${Math.round(weak.accuracy * 100)}).` : ''
  const message =
    game.mode === 'sprint'
      ? `60 saniyede ${firstTry} akor okudun!${firstTry >= 25 ? ' Işık hızı! ⚡' : ''}${weakText}`
      : failed
        ? `Kayıp mektuplar birikti, canların bitti. Acele etme: önce kökü bul, sonra kutuyu seç.${weakText}${tip}`
        : !total
          ? 'Hiç zarf gelmeden bitti.'
          : report.accuracy === 1
            ? `Hiç kayıp mektup yok: ${total} zarfın hepsi ilk bakışta doğru kutuda!`
            : report.accuracy >= 0.75
              ? `Çok iyi bir dağıtım! İlk bakışta doğru kutu: ${firstTry}/${total}.${weakText}`
              : `İyi bir başlangıç. İlk bakışta doğru kutu: ${firstTry}/${total}.${weakText}${tip}`
  return {
    ...report,
    failed,
    stars: failed ? 0 : report.stars,
    message,
    // A game is play: its chords do not move the review cards.
    cards: [],
    reading: report.reading && { ...report.reading, cards: [] },
    arcade: {
      score: game.mode === 'sprint' ? firstTry : game.score,
      bestCombo: game.bestStreak,
      surprises: 0,
      ...(golden.length > 0 && { golden: { shown: golden.length, caught } }),
    },
    post: {
      mode: game.mode,
      level: game.deck.level,
      delivered: game.delivered,
      lost: game.lost,
      firstTry,
      bestStreak: game.bestStreak,
      score: game.mode === 'sprint' ? firstTry : game.score,
      golden: { shown: golden.length, caught },
    },
  }
}
