// Uyuyan Ejderha (pure engine): Notiş slips treasure out of a sleeping
// dragon's cave. Each treasure carries a note and a dynamic. A soft mark (p,
// mp) is a tiptoe: struck too hard, the dragon stirs; three stirs and it wakes
// (a heart). A loud mark (mf, f) is the gong that scares the bats off: too
// soft and they stay. A treasure left too long costs a heart too. Wrong keys
// cost nothing but the treasure's time. Time and velocity are passed in.

import { type CategoryStat, type SessionSummary, starsFor } from '../noteHunter/summary'
import { type Dynamic, DYNAMICS, judgeDynamic, levelOf, type TouchRange, usesTwoLevels } from './dynamics'

export interface Treasure {
  midi: number
  dyn: Dynamic
}

export interface DragonRecord extends Treasure {
  shownAt: number | null
  answeredAt: number | null
  /** The stroke's level (0..1), null when not measured. */
  level: number | null
  /** Played with the right strength (always true when not measured). */
  ok: boolean
  wrong: number[]
  timedOut: boolean
}

export type DragonEvent =
  | { type: 'sneak'; record: DragonRecord }
  | { type: 'gong'; record: DragonRecord }
  /** A soft mark played too hard: the dragon stirs. */
  | { type: 'stir'; record: DragonRecord; wake: number }
  /** A loud mark played too soft: the bats stay. */
  | { type: 'weak'; record: DragonRecord }
  | { type: 'awake'; record: DragonRecord }
  | { type: 'wrong'; midi: number }
  | { type: 'timeout'; record: DragonRecord }
  | { type: 'done' }

/** Stirs before the dragon wakes. */
export const WAKE_MAX = 3
/** Time to take a treasure, at pace 1. */
export const PATIENCE_MS = 7000

export const SOFT: Dynamic[] = ['p', 'mp']

export interface DragonOptions {
  treasures: Treasure[]
  range: TouchRange
  hearts?: number
  /** Adaptive pace: patience is divided by it. */
  pace?: number
  ignoreOctave?: boolean
}

export class DragonGame {
  readonly records: DragonRecord[]
  readonly hearts: number | null
  readonly pace: number
  private heartsUsed = 0
  private index = 0
  /** 0..WAKE_MAX: how close the dragon is to waking. */
  wake = 0
  /** Gongs struck right: the bats that flew off. */
  gongs = 0
  /** Times the dragon woke. */
  wakes = 0
  private range: TouchRange
  private readonly twoLevels: boolean
  private readonly ignoreOctave: boolean

  constructor(opts: DragonOptions) {
    this.records = opts.treasures.map((t) => ({
      ...t,
      shownAt: null,
      answeredAt: null,
      level: null,
      ok: false,
      wrong: [],
      timedOut: false,
    }))
    this.hearts = opts.hearts ?? null
    this.pace = opts.pace ?? 1
    this.range = opts.range
    this.twoLevels = usesTwoLevels(opts.treasures.map((t) => t.dyn))
    this.ignoreOctave = !!opts.ignoreOctave
  }

  get position(): number {
    return this.index
  }
  get current(): DragonRecord | null {
    return this.done ? null : this.records[this.index]
  }
  get failed(): boolean {
    return this.hearts !== null && this.heartsUsed >= this.hearts
  }
  get done(): boolean {
    return this.failed || this.index >= this.records.length
  }
  get heartsLeft(): number | null {
    return this.hearts === null ? null : this.hearts - this.heartsUsed
  }
  get patienceMs(): number {
    return PATIENCE_MS / this.pace
  }
  /** Share of the current treasure's time left, 0..1. */
  patience(now: number): number {
    const r = this.current
    if (!r || r.shownAt === null) return 1
    return Math.max(0, 1 - (now - r.shownAt) / this.patienceMs)
  }

  setRange(range: TouchRange): void {
    this.range = range
  }

  /** The current treasure comes into view (its time starts). */
  show(now: number): void {
    const r = this.current
    if (r && r.shownAt === null) r.shownAt = now
  }

  update(now: number): DragonEvent[] {
    const r = this.current
    if (!r || r.shownAt === null || now - r.shownAt < this.patienceMs) return []
    r.timedOut = true
    r.answeredAt = now
    this.loseHeart()
    return this.advance(now, { type: 'timeout', record: r })
  }

  press(midi: number, now: number, velocity: number | null): DragonEvent[] {
    const r = this.current
    if (!r) return []
    const right = this.ignoreOctave ? (((midi - r.midi) % 12) + 12) % 12 === 0 : midi === r.midi
    if (!right) {
      r.wrong.push(midi)
      return [{ type: 'wrong', midi }]
    }
    r.answeredAt = now
    r.shownAt ??= now
    if (velocity === null) {
      r.ok = true
      return this.advance(now, { type: SOFT.includes(r.dyn) ? 'sneak' : 'gong', record: r })
    }
    r.level = levelOf(velocity, this.range)
    const { score, dir } = judgeDynamic(r.level, r.dyn, this.twoLevels)
    r.ok = score >= 1
    if (r.ok) {
      if (!SOFT.includes(r.dyn)) this.gongs++
      return this.advance(now, { type: SOFT.includes(r.dyn) ? 'sneak' : 'gong', record: r })
    }
    if (dir === 'softer') {
      this.wake++
      if (this.wake >= WAKE_MAX) {
        this.wake = 0
        this.wakes++
        this.loseHeart()
        return this.advance(now, { type: 'awake', record: r })
      }
      return this.advance(now, { type: 'stir', record: r, wake: this.wake })
    }
    return this.advance(now, { type: 'weak', record: r })
  }

  private loseHeart() {
    if (this.hearts !== null) this.heartsUsed++
  }

  private advance(now: number, event: DragonEvent): DragonEvent[] {
    this.index++
    this.show(now)
    return this.done ? [event, { type: 'done' }] : [event]
  }
}

/** The treasures of a lesson: its notes with marks in turn, never three of one mark in a row. */
export function treasureRun(notes: number[], marks: Dynamic[], length: number, random = Math.random): Treasure[] {
  const out: Treasure[] = []
  for (let i = 0; i < length; i++) {
    let dyn = marks[Math.floor(random() * marks.length)]
    if (i >= 2 && out[i - 1].dyn === dyn && out[i - 2].dyn === dyn && marks.length > 1)
      dyn = marks.filter((m) => m !== dyn)[Math.floor(random() * (marks.length - 1))]
    let midi = notes[Math.floor(random() * notes.length)]
    if (i > 0 && midi === out[i - 1].midi && notes.length > 1)
      midi = notes.filter((n) => n !== midi)[Math.floor(random() * (notes.length - 1))]
    out.push({ midi, dyn })
  }
  return out
}

const DRAGON_TOPICS: Record<Dynamic, string> = {
  p: 'p: parmak ucunda (hafif)',
  mp: 'mp: sessiz adımlar (biraz hafif)',
  mf: 'mf: küçük gong (biraz güçlü)',
  f: 'f: büyük gong (güçlü)',
}

/** The report: per mark how often the strength was right, then the keys. Accuracy = treasures taken cleanly. */
export function dragonReport(game: DragonGame): SessionSummary {
  const played = game.records.filter((r) => r.answeredAt !== null)
  const clean = (r: DragonRecord) => r.ok && !r.wrong.length && !r.timedOut
  const perCategory: CategoryStat[] = DYNAMICS.flatMap((dyn) => {
    const of = played.filter((r) => r.dyn === dyn)
    if (!of.length) return []
    const ok = of.filter((r) => r.ok && !r.timedOut).length
    return [{ id: dyn, label: DRAGON_TOPICS[dyn], shown: of.length, firstTry: ok, accuracy: ok / of.length }]
  })
  const keysOk = played.filter((r) => !r.wrong.length && !r.timedOut).length
  if (played.length)
    perCategory.push({
      id: 'keys',
      label: 'Doğru tuşlar',
      shown: played.length,
      firstTry: keysOk,
      accuracy: keysOk / played.length,
    })
  const firstTry = played.filter(clean).length
  const accuracy = played.length ? firstTry / played.length : 0
  const loud = played.filter((r) => r.level !== null && !r.ok && SOFT.includes(r.dyn)).length
  const soft = played.filter((r) => r.level !== null && !r.ok && !SOFT.includes(r.dyn)).length
  const tips = [
    ...(loud ? ['Hafif notalarda tuşa ağırlık vermeden, parmak ucuyla bas'] : []),
    ...(soft ? ['Güçlü notalarda kolunun ağırlığını tuşa bırak'] : []),
    ...(played.some((r) => r.timedOut) ? ['Hazineyi beklemeden al: notayı okuyunca hemen çal'] : []),
  ]
  return {
    failed: game.failed,
    total: played.length,
    firstTry,
    accuracy,
    avgReactionMs: null,
    totalMistakes: played.reduce((n, r) => n + r.wrong.length, 0),
    stars: game.failed ? 0 : starsFor(accuracy),
    perNote: [],
    perCategory,
    weakest: [],
    message: game.failed
      ? 'Ejderha uyandı! Hafif notalarda daha da hafif bas, bir daha dene.'
      : accuracy >= 0.9
        ? 'Ejderha hiç uyanmadı, hazine senin!'
        : 'Hazinenin çoğu senin. Hafiflerle güçlüleri biraz daha ayır.',
    touch: {
      levels: played.map((r) => r.level),
      marks: played.map((r) => r.dyn),
      tips,
      measured: played.some((r) => r.level !== null),
      calm: game.wakes === 0 && !played.some((r) => r.timedOut),
    },
  }
}
