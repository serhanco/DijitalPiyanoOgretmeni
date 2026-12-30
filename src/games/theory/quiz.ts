// Pure engine of the theory lessons: a few explanation cards, then a short quiz.
// Questions are answered by tapping a choice or by pressing a key; the first
// answer counts, a wrong one shows the explanation and the player tries again.

import type { SoundPart } from '../../audio/earSound'
import { type Letter, pitchClass } from '../../music/notes'
import { type CategoryStat, type SessionSummary, starsFor } from '../noteHunter/summary'
import type { ScoreSource } from '../etudes/score'
import type { ReadMeta } from '../reading/meta'
import type { FigureArt } from '../reading/patterns'
import type { ArtNote, ReadStaff } from '../reading/voicing'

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
  /**
   * A few bars of a piece's score (`bars` from 0, inclusive). Akor okuma: only some `staves` (0 the upper),
   * a bar shaded (`mark.bar`, from 0) with the notes of some of its beats (`from`–`to`, quarter beats from
   * the bar's start) coloured, chord names above bars (by bar from 0).
   */
  | {
      kind: 'score'
      piece: string
      /** A score written by rule (an accompaniment pattern), drawn instead of the piece `piece` names. */
      source?: ScoreSource
      /** The same named by its key, numerals and pattern: written when drawn (cards keep the first screen light). */
      figure?: FigureArt
      bars: [number, number]
      staves?: number[]
      mark?: { bar: number; from?: number; to?: number; staves?: number[] }
      labels?: Record<number, string>
      /** Akor okuma: the chord's symbol, written above the marked bar once the question is answered. */
      answer?: string
      /** Akor okuma: names written above bars once the question is answered (a progression's chords). */
      solved?: Record<number, string>
    }
  /** Akor okuma: chords written on a staff, stacked or broken, with the reader's marks. */
  | { kind: 'chords'; staff: ReadStaff; items: ChordArtItem[] }
  /** Dokunuş: the signs of dynamics, articulation and pedal, each with a caption. */
  | { kind: 'touch'; signs: TouchSign[] }

export type TouchSign = 'p' | 'mp' | 'mf' | 'f' | 'cresc' | 'dim' | 'staccato' | 'legato' | 'ped' | 'pedchange'

/** Marks a chord picture can carry. */
export type ChordMark =
  /** The root's head coloured, "kök" beside it. */
  | 'root'
  /** The gap (a fourth) between two notes bracketed: the root sits just above it. */
  | 'gap'
  /** "kök", "üçlü", "beşli" (and "yedili") beside the notes of a root-position chord. */
  | 'parts'
  /** The chord drawn beside a snowman of the same three notes. */
  | 'snowman'
  /** The lowest note coloured: it names the inversion. */
  | 'bass'
  /** The second (two neighbouring notes) of an inverted seventh chord bracketed: its upper note is the root. */
  | 'second'

export interface ChordArtItem {
  /** Low to high for a block chord; in the order played for a broken one. */
  notes: ArtNote[]
  /** Played one after another (an arpeggio) rather than together. */
  broken?: boolean
  /** Written above the chord (its name) and under it. */
  label?: string
  caption?: string
  marks?: ChordMark[]
  /** A broken chord glides together into a block once solved (on a card: over and over). */
  collapse?: boolean
  /** A note coloured, by its index in `notes` (a question about one note). */
  pointer?: number
  /** Renkli akorlar: Do-Mi-Sol-La is Do6 here (its root marked on Do, not La). */
  sixths?: boolean
}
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
  /** Akor okuma: what the question reads (the report, the review cards and the answer-key tests use it). */
  read?: ReadMeta
  /** Played once the question is answered right: the chord just read. */
  solvedSound?: SoundPart[]
}

export interface ChoiceQuestion extends BaseQuestion {
  type: 'choice'
  /** The options' words; with `optionArt` they only name the pictures in the report. */
  options: string[]
  /** Index of the right option. */
  answer: number
  /** Pictures to choose from instead of words. */
  optionArt?: Illustration[]
  /** Played when an option is picked (null: silent): the chord it names. */
  optionSounds?: (SoundPart[] | null)[]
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
  /** Time from the question opening to its first answer (when the caller passes times). */
  ms: number | null
}

export type AnswerResult = 'correct' | 'wrong' | 'ignored'

export class QuizSession {
  readonly records: QuestionRecord[]
  private index = 0
  readonly spec: TheorySpec

  constructor(spec: TheorySpec) {
    this.spec = spec
    this.records = spec.questions.map((q) => ({ topic: q.topic, wrong: [], ms: null }))
  }

  private openedAt: number | null = null

  /** The current question is on screen from `at` (ms): its first answer is timed from here. */
  open(at: number) {
    this.openedAt = at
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

  /** Tap an option of a choice question (`at`: when, for the reading time). */
  choose(option: number, at?: number): AnswerResult {
    const q = this.current
    if (!q || q.type !== 'choice') return 'ignored'
    return this.judge(option === q.answer, option, at)
  }

  /** A key pressed during a key question. */
  press(midi: number, at?: number): AnswerResult {
    const q = this.current
    if (!q || q.type !== 'key') return 'ignored'
    return this.judge(pitchClass(midi) === q.pitchClass, midi, at)
  }

  private judge(right: boolean, answer: number, at?: number): AnswerResult {
    const record = this.records[this.index]
    if (record.ms === null && at !== undefined && this.openedAt !== null) record.ms = Math.max(0, at - this.openedAt)
    if (right) {
      this.openedAt = null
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
