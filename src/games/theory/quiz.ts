// Pure engine of the theory lessons: a few explanation cards, then a short quiz.
// Questions are answered by tapping a choice or by pressing a key; the first
// answer counts, a wrong one shows the explanation and the player tries again.

import type { SoundPart } from '../../audio/earSound'
import { type Letter, pitchClass } from '../../music/notes'
import { type CategoryStat, type SessionSummary, starsFor } from '../noteHunter/summary'

/** Pictures drawn next to a card or a question. */
export type Illustration =
  | {
      kind: 'keyboard'
      low: number
      high: number
      /** Keys drawn highlighted. */
      marks?: number[]
      /** Brackets over the groups of two and three black keys. */
      groups?: boolean
      /** Note names on the white keys. */
      labels?: boolean
      /** Do position finger numbers above the keys: right hand from middle C, left hand from the C below. */
      fingers?: 'right' | 'left'
    }
  | {
      kind: 'staff'
      /** Whole notes, left to right. */
      notes?: number[]
      /** Note names under the notes. */
      names?: boolean
      /** A word under each note (e.g. "çizgi", "ara"). */
      captions?: string[]
      /** Number the lines 1–5 from the bottom. */
      numbers?: 'lines'
      /** Draw the treble clef (default true). */
      clef?: boolean
      /** Bass clef instead of treble. */
      bass?: boolean
      /** Highlight this line (1–5). */
      highlight?: number
      /** Key signature after the clef: sharps above 0, flats below. */
      keySig?: number
      /** Notes by their written name instead of `notes` (B♭ is not A♯ on the staff); an accidental the key signature does not give is drawn. */
      spelled?: { letter: Letter; octave: number; acc: number }[]
    }
  | { kind: 'hand'; hand: 'right' | 'left'; highlight?: number; hideNumbers?: boolean }
  /** Whole, half and quarter notes, optionally with their beats. */
  | { kind: 'durations'; beats?: boolean }
  /** A rhythm pattern ("q q h | w") on one line, counted under the notes ("1 ve 2"). */
  | { kind: 'rhythm'; pattern: string; beatsPerBar?: number }
  /** Nota Şelalesi: notes ("E4/q") falling onto a white-key keyboard; `left` marks the left hand's notes. */
  | { kind: 'waterfall'; low: number; high: number; notes: string; left?: string }
  /** A few bars of an étude's score (`bars` from 0, inclusive). */
  | { kind: 'score'; piece: string; bars: [number, number] }
  /** Dokunuş: the signs of dynamics, articulation and pedal, each with a caption. */
  | { kind: 'touch'; signs: TouchSign[] }

export type TouchSign = 'p' | 'mp' | 'mf' | 'f' | 'cresc' | 'dim' | 'staccato' | 'legato' | 'ped' | 'pedchange'

export interface TheoryCard {
  title: string
  text: string
  art?: Illustration
  /** Played by the card's "Dinle" button: parts in turn (ear lessons). */
  sound?: SoundPart[]
}

interface BaseQuestion {
  /** Topic id, a key of `TheorySpec.topics`. */
  topic: string
  prompt: string
  art?: Illustration
  /** Played when the question opens and by its "Dinle" button. */
  sound?: SoundPart[]
  /** Shown after a wrong answer, and in the report for missed questions. */
  explain: string
}

export interface ChoiceQuestion extends BaseQuestion {
  type: 'choice'
  options: string[]
  /** Index of the right option. */
  answer: number
}

export interface KeyQuestion extends BaseQuestion {
  type: 'key'
  /** Any key of this pitch class is right (0 = Do). */
  pitchClass: number
}

export type Question = ChoiceQuestion | KeyQuestion

export interface TheorySpec {
  cards: TheoryCard[]
  questions: Question[]
  /** Topic id → label used in the report. */
  topics: Record<string, string>
}

export interface QuestionRecord {
  topic: string
  /** Wrong answers before the right one: option indices, or MIDI numbers for key questions. */
  wrong: number[]
}

export type AnswerResult = 'correct' | 'wrong' | 'ignored'

export class QuizSession {
  readonly records: QuestionRecord[]
  private index = 0
  readonly spec: TheorySpec

  constructor(spec: TheorySpec) {
    this.spec = spec
    this.records = spec.questions.map((q) => ({ topic: q.topic, wrong: [] }))
  }

  get position(): number {
    return this.index
  }

  get done(): boolean {
    return this.index >= this.spec.questions.length
  }

  get current(): Question | null {
    return this.done ? null : this.spec.questions[this.index]
  }

  /** Tap an option of a choice question. */
  choose(option: number): AnswerResult {
    const q = this.current
    if (!q || q.type !== 'choice') return 'ignored'
    return this.judge(option === q.answer, option)
  }

  /** A key pressed during a key question. */
  press(midi: number): AnswerResult {
    const q = this.current
    if (!q || q.type !== 'key') return 'ignored'
    return this.judge(pitchClass(midi) === q.pitchClass, midi)
  }

  private judge(right: boolean, answer: number): AnswerResult {
    if (right) {
      this.index++
      return 'correct'
    }
    this.records[this.index].wrong.push(answer)
    return 'wrong'
  }
}

/** Report of a quiz: right on the first try per topic, and the explanations of missed questions. */
export function summarizeQuiz(spec: TheorySpec, records: QuestionRecord[]): SessionSummary {
  const total = records.length
  const firstTry = records.filter((r) => r.wrong.length === 0).length
  const accuracy = total ? firstTry / total : 0

  const perCategory: CategoryStat[] = Object.entries(spec.topics)
    .map(([id, label]) => {
      const rs = records.filter((r) => r.topic === id)
      const ok = rs.filter((r) => r.wrong.length === 0).length
      return { id, label, shown: rs.length, firstTry: ok, accuracy: rs.length ? ok / rs.length : 0 }
    })
    .filter((c) => c.shown > 0)

  const missed = records.flatMap((r, i) => (r.wrong.length ? [spec.questions[i].explain] : []))
  const weakTopic = [...perCategory].sort((a, b) => a.accuracy - b.accuracy)[0]

  return {
    failed: false,
    total,
    firstTry,
    accuracy,
    avgReactionMs: null,
    totalMistakes: records.reduce((n, r) => n + r.wrong.length, 0),
    stars: starsFor(accuracy),
    perNote: [],
    perCategory,
    weakest: [],
    quiz: { missed },
    message:
      accuracy === 1
        ? 'Hepsini ilk denemede bildin! Temelin sağlam.'
        : accuracy >= 0.75
          ? `Çok iyi! Yalnızca “${weakTopic.label}” konusuna bir kez daha göz at.`
          : `İyi bir başlangıç. “${weakTopic.label}” konusunu tekrar okuyup testi bir daha dene.`,
  }
}
