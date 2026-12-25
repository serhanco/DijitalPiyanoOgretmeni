// Pure engine of the Dokunuş lessons: a written passage played step by step
// (like a melody, no metronome), judged not only on the keys but on how they
// are played: how hard (p, mf, f, crescendo, the melody over its
// accompaniment), how long (legato, staccato) and with the sustain pedal
// (direct pedal, legato pedal). Time and velocity are passed in.

import type { Step } from '../melody/session'
import { type Dynamic, judgeDynamic, levelOf, type TouchRange, usesTwoLevels } from './dynamics'

export type Hairpin = 'cresc' | 'dim'
/** Legato joins this step to the next; staccato keeps it short. */
export type Articulation = 'legato' | 'staccato'
/**
 * direct: press the pedal with the keys and lift it before the next step.
 * catch: press it just after the keys (the first chord of a legato pedal).
 * change: lift it as the keys go down and press it again right after (legato pedal).
 */
export type PedalMark = 'direct' | 'catch' | 'change'

export interface TouchStep extends Step {
  dyn?: Dynamic
  /** Each step of a crescendo is louder than the one before; of a decrescendo, softer. */
  hairpin?: Hairpin
  art?: Articulation
  pedal?: PedalMark
  /** The melody (treble notes) louder than the accompaniment (bass notes). */
  balance?: boolean
}

export type TouchTopic =
  | 'keys'
  | 'p'
  | 'mp'
  | 'mf'
  | 'f'
  | 'cresc'
  | 'dim'
  | 'balance'
  | 'legato'
  | 'staccato'
  | 'pedal-direct'
  | 'pedal-legato'

export const TOUCH_TOPICS: Record<TouchTopic, string> = {
  keys: 'Doğru tuşlar',
  p: 'p: hafif çalmak',
  mp: 'mp: biraz hafif',
  mf: 'mf: biraz güçlü',
  f: 'f: güçlü çalmak',
  cresc: 'Crescendo (giderek güçlenme)',
  dim: 'Decrescendo (giderek hafifleme)',
  balance: 'Melodi güçlü, eşlik hafif',
  legato: 'Legato (bağlı çalmak)',
  staccato: 'Staccato (kesik çalmak)',
  'pedal-direct': 'Doğrudan pedal',
  'pedal-legato': 'Bağlı pedal',
}

export interface TouchCheck {
  topic: TouchTopic
  /** 0..1 */
  score: number
  /** What to do differently, when it was not right. */
  tip?: string
}

interface Press {
  midi: number
  on: number
  off: number | null
  /** Velocity 0..1 from a MIDI keyboard; null when the stroke cannot be measured (screen, computer keys). */
  velocity: number | null
}

export interface TouchRecord {
  /** Wrong keys pressed before the step was complete. */
  wrong: number[]
  presses: Press[]
  /** First right key of the step. */
  start: number | null
  /** The step's level (0..1, the loudest key), when measured. */
  level: number | null
  checks: TouchCheck[]
  /** Articulation and pedal checks are final (they wait for the next step). */
  settled: boolean
}

export type TouchPressResult = 'partial' | 'step' | 'wrong' | 'ignored'

/** Staccato: released within this long. Half a point up to STACCATO_HALF_MS. */
export const STACCATO_MS = 300
export const STACCATO_HALF_MS = 450
/** Legato: the previous key lifts between LEGATO_GAP_MS before and LEGATO_OVERLAP_MS after the next press. */
export const LEGATO_GAP_MS = 40
export const LEGATO_OVERLAP_MS = 150
/** Half a point for a gap or an overlap up to these. */
export const LEGATO_GAP_HALF_MS = 120
export const LEGATO_OVERLAP_HALF_MS = 300
/** Direct pedal: down this close to the keys. */
export const PEDAL_EARLY_MS = 80
export const PEDAL_DIRECT_LATE_MS = 300
/** Legato pedal: lifted within this long of the keys (and pressed again before the next step). */
export const PEDAL_CHANGE_LATE_MS = 400
/** A crescendo step must be at least this much louder than the step before. */
export const HAIRPIN_STEP = 0.03
/** The melody must be at least this much louder than the accompaniment. */
export const BALANCE_GAP = 0.15

export interface TouchOptions {
  steps: TouchStep[]
  hearts?: number
  ignoreOctave?: boolean
  range: TouchRange
  /** The pedal is down when the lesson starts. */
  pedalDown?: boolean
}

export class TouchSession {
  readonly steps: TouchStep[]
  readonly records: TouchRecord[]
  readonly hearts: number | null
  private heartsUsed = 0
  private index = 0
  private got = new Set<number>()
  private range: TouchRange
  private readonly twoLevels: boolean
  private readonly ignoreOctave: boolean
  private pedals: { down: boolean; time: number }[] = []
  private readonly pedalAtStart: boolean
  private finishedAt: number | null = null

  constructor(opts: TouchOptions) {
    this.steps = opts.steps
    this.hearts = opts.hearts ?? null
    this.range = opts.range
    this.ignoreOctave = !!opts.ignoreOctave
    this.pedalAtStart = !!opts.pedalDown
    this.twoLevels = usesTwoLevels(opts.steps.map((s) => s.dyn))
    this.records = opts.steps.map(() => ({
      wrong: [],
      presses: [],
      start: null,
      level: null,
      checks: [],
      settled: false,
    }))
  }

  get position(): number {
    return this.index
  }
  get done(): boolean {
    return this.index >= this.steps.length || this.failed
  }
  get failed(): boolean {
    return this.hearts !== null && this.heartsUsed >= this.hearts
  }
  get heartsLeft(): number | null {
    return this.hearts === null ? null : this.hearts - this.heartsUsed
  }
  /** Keys of the current step already played. */
  get played(): number[] {
    return [...this.got]
  }

  /** A new calibration (the learner switched keyboards). */
  setRange(range: TouchRange): void {
    this.range = range
  }

  private same(a: number, b: number): boolean {
    return this.ignoreOctave ? (((a - b) % 12) + 12) % 12 === 0 : a === b
  }

  /**
   * A key pressed. `velocity` is null when it cannot be measured. Returns the
   * result and the checks that became final with it (for the live tips).
   */
  press(midi: number, time: number, velocity: number | null): { result: TouchPressResult; checks: TouchCheck[] } {
    if (this.done) return { result: 'ignored', checks: [] }
    const step = this.steps[this.index]
    const rec = this.records[this.index]
    const note = step.notes.find((n) => this.same(n.midi, midi) && !this.got.has(n.midi))
    if (!note) {
      if (step.notes.some((n) => this.same(n.midi, midi))) return { result: 'ignored', checks: [] }
      rec.wrong.push(midi)
      this.heartsUsed += this.hearts === null ? 0 : 1
      return { result: 'wrong', checks: [] }
    }
    const settledBefore = this.index > 0 && rec.start === null
    // A key struck again has come up in between, even if its release was not seen.
    const before = this.openPress(note.midi)
    if (before) before.off = time
    rec.start ??= time
    rec.presses.push({ midi: note.midi, on: time, off: null, velocity })
    this.got.add(note.midi)
    // The step before is final once this one has started (legato and pedal look at this press).
    const checks = settledBefore ? this.settle(time, false) : []
    if (this.got.size < step.notes.length) return { result: 'partial', checks }
    this.got.clear()
    checks.push(...this.judgeStroke(this.index))
    this.index++
    return { result: 'step', checks }
  }

  release(midi: number, time: number): TouchCheck[] {
    const open = this.openPress(midi)
    if (open && open.on <= time) open.off = time
    return this.settle(time, false)
  }

  /** The latest press of a key still down. */
  private openPress(midi: number): Press | undefined {
    for (let i = this.records.length - 1; i >= 0; i--) {
      const p = this.records[i].presses.findLast((x) => x.midi === midi && x.off === null)
      if (p) return p
    }
    return undefined
  }

  pedal(down: boolean, time: number): void {
    this.pedals.push({ down, time })
  }

  /** The end: every step still waiting is judged. Returns the checks that became final. */
  finish(now: number): TouchCheck[] {
    this.finishedAt = now
    return this.settle(now, true)
  }

  // --- judging -------------------------------------------------------------

  /** Checks known as soon as the step is complete: how hard. */
  private judgeStroke(i: number): TouchCheck[] {
    const step = this.steps[i]
    const rec = this.records[i]
    const measured = rec.presses.filter((p) => p.velocity !== null)
    if (!measured.length || measured.length < rec.presses.length) return []
    const levels = measured.map((p) => ({ midi: p.midi, level: levelOf(p.velocity!, this.range) }))
    rec.level = Math.max(...levels.map((l) => l.level))
    const checks: TouchCheck[] = []
    if (step.dyn) {
      const { score, dir } = judgeDynamic(rec.level, step.dyn, this.twoLevels)
      checks.push({
        topic: step.dyn,
        score,
        tip:
          dir === 'softer'
            ? `${step.dyn}: daha hafif bas`
            : dir === 'louder'
              ? `${step.dyn}: daha güçlü bas`
              : undefined,
      })
    }
    if (step.hairpin && i > 0 && this.records[i - 1].level !== null) {
      const diff = (rec.level - this.records[i - 1].level!) * (step.hairpin === 'cresc' ? 1 : -1)
      const score = diff >= HAIRPIN_STEP ? 1 : diff > -HAIRPIN_STEP ? 0.5 : 0
      checks.push({
        topic: step.hairpin,
        score,
        tip:
          score === 1
            ? undefined
            : step.hairpin === 'cresc'
              ? 'Crescendo: her nota bir öncekinden biraz daha güçlü'
              : 'Decrescendo: her nota bir öncekinden biraz daha hafif',
      })
    }
    if (step.balance) {
      const byClef = (clef: string) =>
        levels.filter((l) => step.notes.find((n) => n.midi === l.midi)?.clef === clef).map((l) => l.level)
      const melody = byClef('treble')
      const accompaniment = byClef('bass')
      if (melody.length && accompaniment.length) {
        const gap = Math.max(...melody) - Math.max(...accompaniment)
        const score = Math.min(1, Math.max(0, gap / BALANCE_GAP))
        checks.push({
          topic: 'balance',
          score,
          tip: score < 1 ? 'Sağ el melodiyi daha güçlü, sol el eşliği daha hafif çal' : undefined,
        })
      }
    }
    rec.checks.push(...checks)
    return checks
  }

  /** Steps whose articulation and pedal can be judged now. */
  private settle(now: number, end: boolean): TouchCheck[] {
    const out: TouchCheck[] = []
    for (let i = 0; i < this.steps.length; i++) {
      const rec = this.records[i]
      if (rec.settled || rec.start === null || i >= this.index) continue
      const next = this.records[i + 1]?.start ?? null
      if (next === null && !end) continue
      const until = next ?? this.finishedAt ?? now
      const step = this.steps[i]
      // Legato waits for the keys to lift (or for the overlap to be clearly too long).
      if (
        step.art === 'legato' &&
        !end &&
        rec.presses.some((p) => p.off === null) &&
        now < (next ?? now) + LEGATO_OVERLAP_HALF_MS
      )
        continue
      const checks = [...this.articulation(i, until), ...this.pedalCheck(i, until)]
      rec.checks.push(...checks)
      rec.settled = true
      out.push(...checks)
    }
    return out
  }

  private articulation(i: number, until: number): TouchCheck[] {
    const step = this.steps[i]
    const rec = this.records[i]
    if (step.art === 'staccato') {
      const held = Math.max(...rec.presses.map((p) => (p.off ?? until) - p.on))
      const score = held <= STACCATO_MS ? 1 : held <= STACCATO_HALF_MS ? 0.5 : 0
      return [
        { topic: 'staccato', score, tip: score < 1 ? 'Staccato: tuşa dokunup hemen bırak, zıplar gibi' : undefined },
      ]
    }
    if (step.art === 'legato') {
      const next = this.records[i + 1]?.start ?? null
      // The last step of a passage has nothing to join to.
      if (next === null) return []
      const lift = Math.max(...rec.presses.map((p) => p.off ?? Infinity))
      const overlap = lift - next
      if (overlap >= -LEGATO_GAP_MS && overlap <= LEGATO_OVERLAP_MS) return [{ topic: 'legato', score: 1 }]
      if (overlap < 0)
        return [
          {
            topic: 'legato',
            score: -overlap <= LEGATO_GAP_HALF_MS ? 0.5 : 0,
            tip: 'Legato: arada boşluk kaldı; parmağı ancak sonraki tuşa basarken kaldır',
          },
        ]
      return [
        {
          topic: 'legato',
          score: overlap <= LEGATO_OVERLAP_HALF_MS ? 0.5 : 0,
          tip: 'Legato: iki nota üst üste bindi; önceki tuşu hemen bırak',
        },
      ]
    }
    return []
  }

  private pedalWasDown(at: number): boolean {
    let down = this.pedalAtStart
    for (const e of this.pedals) if (e.time <= at) down = e.down
    return down
  }

  private pedalCheck(i: number, until: number): TouchCheck[] {
    const step = this.steps[i]
    const rec = this.records[i]
    // The pedal is judged only with a real keyboard (the strokes were measured).
    if (!step.pedal || rec.presses.some((p) => p.velocity === null)) return []
    const start = rec.start!
    const between = (from: number, to: number, down: boolean) =>
      this.pedals.filter((e) => e.down === down && e.time >= from && e.time <= to)
    if (step.pedal === 'direct') {
      const press = between(start - PEDAL_EARLY_MS, start + PEDAL_DIRECT_LATE_MS, true)[0]
      const ok = !!press
      // Lifted before the next step comes (not needed after the last one).
      const lifted =
        this.steps[i + 1] === undefined || between(press?.time ?? start, until + PEDAL_EARLY_MS, false).length > 0
      const score = (ok ? 0.5 : 0) + (lifted ? 0.5 : 0)
      return [
        {
          topic: 'pedal-direct',
          score,
          tip: !ok
            ? 'Pedala tuşlarla birlikte bas'
            : !lifted
              ? 'Sonraki akordan önce pedalı kaldır, sesler karışmasın'
              : undefined,
        },
      ]
    }
    if (step.pedal === 'catch') {
      const ok = this.pedalWasDown(until) || between(start, until, true).length > 0
      return [{ topic: 'pedal-legato', score: ok ? 1 : 0, tip: ok ? undefined : 'Akoru çaldıktan sonra pedala bas' }]
    }
    // change: up as the keys go down, then down again before the next step.
    const ups = between(start - PEDAL_EARLY_MS, until, false)
    const up = ups[0]
    const downAfter = up ? between(up.time, until, true).length > 0 : false
    const wasDown = this.pedalWasDown(start - PEDAL_EARLY_MS - 1)
    let score = 1
    let tip: string | undefined
    if (!up) {
      score = 0
      tip = 'Pedalı kaldırmadın, akorlar birbirine karıştı'
    } else if (up.time > start + PEDAL_CHANGE_LATE_MS) {
      score = 0.5
      tip = 'Pedalı geç kaldırdın, sesler karıştı: yeni akora basarken kaldır'
    } else if (!wasDown) {
      score = 0.5
      tip = 'Pedalı erken kaldırdın, arada boşluk kaldı'
    }
    if (up && !downAfter) {
      score = Math.min(score, 0.5)
      tip ??= 'Kaldırdıktan hemen sonra pedala yeniden bas'
    }
    return [{ topic: 'pedal-legato', score, tip }]
  }
}
