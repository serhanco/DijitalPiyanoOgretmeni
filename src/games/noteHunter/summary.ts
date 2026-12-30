// Turns a finished session into the report shown on the results screen.

import type { ReadingSummary } from '../reading/report'
import type { PostSummary } from '../reading/post'
import type { TouchSummary } from '../touch/report'
import type { Ghost } from '../../progress/ghost'
import {
  type Clef,
  HAND_LABELS,
  type Hand,
  handOf,
  PLACEMENT_LABELS,
  type StaffPlacement,
  staffPlacement,
} from '../../music/notes'
import type { HoldSummary } from '../../rhythm/hold'
import type { Judgement } from '../../rhythm/timing'
import type { TempoLadderSummary } from '../../rhythm/tempoLadder'
import type { ChordSummary } from '../chords/report'
import type { EarSummary } from '../ear/session'
import type { MemorySummary } from '../memory/engine'
import type { ScaleSummary } from '../scales/steps'
import type { BossSummary } from '../boss/report'
import type { PlacementSummary } from '../../progress/placement'
import type { SongSummary } from '../songs/report'
import type { CardResult } from '../../progress/srs'
import type { MixSummary } from '../../progress/mix'
import type { DuetSummary } from '../duet/session'
import { firstTryOk, type PromptRecord } from './session'

export interface NoteStat {
  midi: number
  /** The staff it was read on (the same key on the other staff is a separate entry). */
  clef: Clef
  shown: number
  firstTry: number
  accuracy: number
  avgReactionMs: number | null
  /** Notes pressed by mistake when this one was asked, most frequent first. */
  confusedWith: { midi: number; count: number }[]
}

export interface CategoryStat {
  /** Topic id: a staff placement, or a rhythm value for rhythm lessons. */
  id: string
  label: string
  shown: number
  firstTry: number
  accuracy: number
}

export interface SessionSummary {
  /** True when the hearts ran out before the end. */
  failed: boolean
  total: number
  firstTry: number
  accuracy: number // 0..1
  avgReactionMs: number | null
  totalMistakes: number
  stars: 0 | 1 | 2 | 3
  perNote: NoteStat[]
  perCategory: CategoryStat[]
  /** Notes worth practising, weakest first. */
  weakest: NoteStat[]
  /** Short encouragement or advice for the player. */
  message: string
  /** Rhythm lessons: how well the presses fell on the beat. */
  timing?: TimingSummary
  /** Lessons with both staves: accuracy and speed per hand. */
  hands?: HandStat[]
  /** Two-hand lessons: how close together the two hands pressed. */
  sync?: SyncSummary
  /** Scale lessons: evenness and thumb crossings. */
  scale?: ScaleSummary
  /** Melodi Hafızası: the longest runs remembered. */
  memory?: MemorySummary
  /** Tempo merdiveni: the tempos played, passed, and the new starting tempo. */
  tempoLadder?: TempoLadderSummary
  /** Chord lessons: how together the notes came down, the late note, the weakest chords. */
  chords?: ChordSummary
  /** Kulak Dedektifi: cases solved, replays and the answers most often confused. */
  ear?: EarSummary
  /** Nota Şelalesi: success per section, repeats and what to practise next. */
  song?: SongSummary
  /** Unit boss: the phases, the damage they did and whether the boss fell. */
  boss?: BossSummary
  /** Günün Karışımı: the phases played. */
  mix?: MixSummary
  /** Lessons made of other lessons (boss, mix): the spaced-repetition cards their phases played. */
  cards?: CardResult[]
  /** Theory quizzes: the explanations of the questions missed on the first try. */
  quiz?: { missed: string[] }
  /** Written names of black keys when they differ from the sharp name (Si♭, not La#). */
  noteNames?: Record<number, string>
  /** Arcade games: the points (doubled during surprises), the longest run of right answers and the surprises met. */
  arcade?: ArcadeStats
  /** Hayalet: this run, to race next time if it is the best. */
  ghost?: Ghost
  /** Çift Kişilik Davul: each round's turn and score, and the free answers in the learner's own rhythm. */
  duet?: DuetSummary
  /** İpucu parıltısı: the notes found after their key glowed (not counted as first-try answers). */
  hinted?: { count: number; notes: number[] }
  /** Yerleştirme sınavı: each section's verdict and the lessons opened. */
  placement?: PlacementSummary
  /** Dokunuş: the strength of each stroke against its mark and the touch tips. */
  touch?: TouchSummary
  /** Günün Deşifresi: notes kept going (not missed) and the longest clean run. */
  sight?: { level: number; total: number; kept: number; flow: number; longestRun: number }
  /** Akor Okuma Atölyesi: reading time, the tempting mistakes, the answers confused and the chords read. */
  reading?: ReadingSummary
  /** Akor Postası and Hızlı Okuma: envelopes delivered and lost, the longest run, the golden ones. */
  post?: PostSummary
}

export interface ArcadeStats {
  score: number
  bestCombo: number
  surprises: number
  /** Altın balonlar / müşteriler: shown, and played right on the first try. */
  golden?: { shown: number; caught: number }
  /** Ses katmanları: the notes played right, in order, for "Melodini dinle" (note games). */
  melody?: number[]
  /** Bilinen şarkılar: the songs the game reached, as "title · original". */
  songs?: string[]
}

export interface HandStat {
  hand: Hand
  label: string
  shown: number
  firstTry: number
  accuracy: number
  avgReactionMs: number | null
}

export interface SyncSummary {
  /** Steps where both hands play at once. */
  pairs: number
  /** Of those, pressed within TOGETHER_MS of each other. */
  together: number
  /** Mean gap between the two hands' presses. */
  meanGapMs: number | null
  /** Mean signed gap: negative = left hand first. */
  meanLeadMs: number | null
}

export interface TimingSummary {
  counts: Record<Judgement, number>
  /** Notes to play (rests not included). */
  notes: number
  /** Mean signed offset of the played notes: negative = early. */
  meanOffsetMs: number | null
  meanAbsOffsetMs: number | null
  /** Every played note's offset, for the spread chart. */
  offsets: number[]
  restsKept: number
  rests: number
  /** Presses near no note. */
  stray: number
  bestCombo: number
  bpm: number
  /** Rhythm lessons on the staff: how long the notes were held. */
  hold?: HoldSummary
}

export function avg(values: number[]): number | null {
  return values.length ? values.reduce((a, b) => a + b, 0) / values.length : null
}

export function starsFor(accuracy: number): 0 | 1 | 2 | 3 {
  if (accuracy >= 0.9) return 3
  if (accuracy >= 0.75) return 2
  if (accuracy >= 0.5) return 1
  return 0
}

function messageFor(accuracy: number, avgReactionMs: number | null): string {
  const fast = avgReactionMs !== null && avgReactionMs < 1500
  if (accuracy >= 0.95)
    return fast ? 'Kusursuz ve hızlı! Bir sonraki derse hazırsın.' : 'Kusursuz! Şimdi biraz daha hızlanmayı dene.'
  if (accuracy >= 0.8) return 'Çok iyi gidiyorsun. Zorlandığın notaları bir tur daha çalış.'
  if (accuracy >= 0.6) return 'Güzel ilerleme. Aşağıdaki notalar üzerinde biraz daha durmaya değer.'
  return 'Her tekrar seni güçlendirir. Acele etme, önce doğru notayı bulmaya odaklan.'
}

/** The notes found after their key glowed, for the report. */
function hintedOf(records: PromptRecord[]): Pick<SessionSummary, 'hinted'> {
  const rs = records.filter((r) => r.hinted && r.answeredAt !== null)
  return rs.length ? { hinted: { count: rs.length, notes: [...new Set(rs.map((r) => r.target))] } } : {}
}

export function summarize(records: PromptRecord[], clef: Clef, failed = false): SessionSummary {
  const clefOf = (r: PromptRecord) => r.clef ?? clef
  const byNote = new Map<string, PromptRecord[]>()
  for (const r of records) {
    const key = `${clefOf(r)}:${r.target}`
    const list = byNote.get(key) ?? []
    list.push(r)
    byNote.set(key, list)
  }

  const reaction = (r: PromptRecord) => (r.shownAt !== null && r.answeredAt !== null ? r.answeredAt - r.shownAt : null)
  // Reaction time only counts prompts answered right on the first try.
  const cleanReactions = (rs: PromptRecord[]) =>
    rs
      .filter(firstTryOk)
      .map(reaction)
      .filter((x): x is number => x !== null)

  const perNote: NoteStat[] = [...byNote.values()]
    .map((rs) => {
      const confusions = new Map<number, number>()
      for (const r of rs) for (const w of r.wrongPresses) confusions.set(w, (confusions.get(w) ?? 0) + 1)
      const firstTry = rs.filter(firstTryOk).length
      return {
        midi: rs[0].target,
        clef: clefOf(rs[0]),
        shown: rs.length,
        firstTry,
        accuracy: firstTry / rs.length,
        avgReactionMs: avg(cleanReactions(rs)),
        confusedWith: [...confusions.entries()]
          .map(([m, count]) => ({ midi: m, count }))
          .sort((a, b) => b.count - a.count),
      }
    })
    .sort((a, b) => a.midi - b.midi || (a.clef === 'bass' ? -1 : 1))

  const categories = new Map<StaffPlacement, { shown: number; firstTry: number }>()
  for (const r of records) {
    const p = staffPlacement(r.target, clefOf(r))
    const c = categories.get(p) ?? { shown: 0, firstTry: 0 }
    c.shown++
    if (firstTryOk(r)) c.firstTry++
    categories.set(p, c)
  }
  const order: StaffPlacement[] = ['line', 'space', 'outside']
  const perCategory: CategoryStat[] = order
    .filter((p) => categories.has(p))
    .map((p) => {
      const c = categories.get(p)!
      return { id: p, label: PLACEMENT_LABELS[p], ...c, accuracy: c.firstTry / c.shown }
    })

  const total = records.length
  const firstTry = records.filter(firstTryOk).length
  const accuracy = total ? firstTry / total : 0
  const avgReactionMs = avg(cleanReactions(records))

  const weakest = perNote
    .filter((n) => n.accuracy < 1)
    .sort((a, b) => a.accuracy - b.accuracy || (b.avgReactionMs ?? 0) - (a.avgReactionMs ?? 0))
    .slice(0, 3)

  const clefs = new Set(records.map(clefOf))
  const hands: HandStat[] | undefined =
    clefs.size > 1
      ? (['right', 'left'] as Hand[]).map((hand) => {
          const rs = records.filter((r) => handOf(clefOf(r)) === hand)
          const ok = rs.filter(firstTryOk).length
          return {
            hand,
            label: HAND_LABELS[hand],
            shown: rs.length,
            firstTry: ok,
            accuracy: rs.length ? ok / rs.length : 0,
            avgReactionMs: avg(cleanReactions(rs)),
          }
        })
      : undefined

  return {
    failed,
    total,
    firstTry,
    accuracy,
    avgReactionMs,
    totalMistakes: records.reduce((n, r) => n + r.wrongPresses.length, 0),
    stars: failed ? 0 : starsFor(accuracy),
    perNote,
    perCategory,
    weakest,
    ...(hands && { hands }),
    ...hintedOf(records),
    message: failed
      ? 'Sorun değil, hata yapa yapa öğreniyoruz. Notaları acele etmeden bulmaya odaklanıp tekrar dene.'
      : messageFor(accuracy, avgReactionMs),
  }
}
