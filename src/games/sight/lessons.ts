// Günün Deşifresi lessons: today's piece at the learner's level, and a few
// fixed practice pieces per level (the Deşifre screen). Both play on the
// metronome from the score, like an étude in rhythm mode. The level moves by
// itself: three good days take it up, a poor one down. Pure.

import { etude } from '../etudes/part'
import type { NoteLesson } from '../noteHunter/lessons'
import { waterfall } from '../songs/lessons'
import { SIGHT_MAX_LEVEL, sightLevel, sightPiece } from './generate'

export const SIGHT_DAILY_ID = 'sight-daily'
/** Practice pieces per level. */
export const SIGHT_PRACTICE = 3
/** Seconds to look at the piece before it starts. */
export const SIGHT_PREVIEW_S = 10
/** A day counts as good from this accuracy, and as poor below SIGHT_POOR. */
export const SIGHT_GOOD = 0.85
export const SIGHT_POOR = 0.6
/** Good days that raise the level. */
export const SIGHT_GOOD_DAYS = 3

export interface SightProgress {
  level: number
  /** Good days since the level last changed. */
  good: number
  /** The last day the daily piece counted (YYYY-MM-DD). */
  day: string | null
  /** Days the daily piece was played. */
  days: number
}

export const NEW_SIGHT: SightProgress = { level: 1, good: 0, day: null, days: 0 }

export const isSightId = (id: string) => id.startsWith('sight-')

/** After a daily piece: only the first play of a day counts. */
export function nextSight(p: SightProgress, accuracy: number, failed: boolean, today: string): SightProgress {
  if (p.day === today) return p
  const days = p.days + 1
  if (failed || accuracy < SIGHT_POOR) return { level: Math.max(1, p.level - 1), good: 0, day: today, days }
  if (accuracy < SIGHT_GOOD) return { ...p, day: today, days }
  const good = p.good + 1
  if (good >= SIGHT_GOOD_DAYS && p.level < SIGHT_MAX_LEVEL) return { level: p.level + 1, good: 0, day: today, days }
  return { ...p, good: Math.min(good, SIGHT_GOOD_DAYS), day: today, days }
}

function sightLesson(id: string, level: number, seed: string, title: string, daily: boolean): NoteLesson {
  const def = sightLevel(level)
  const piece = sightPiece(def, seed)
  const song = etude(piece.score, {
    title,
    original: `Deşifre, seviye ${level}: ${def.title}`,
    origin: 'Dijital Piyano Öğretmeni, kurala göre her gün yeni yazılır',
    fact: 'Deşifre, bir parçayı ilk kez görüp durmadan çalmaktır. Hata yapınca durma: bir sonraki notaya bak ve devam et. Müzisyenler bunu her gün biraz çalışarak geliştirir.',
    bpm: def.bpm,
  })
  const hands = def.left ? 'both' : 'right'
  const lesson = waterfall(
    id,
    title,
    `Seviye ${level}: ${def.title}. ${SIGHT_PREVIEW_S} saniye bak, sonra metronomla durmadan çal.`,
    { songs: [song], hands, mode: 'tempo', bars: [0, def.bars - 1] },
    { bpm: def.bpm },
  )
  return { ...lesson, kind: 'etude', sight: { level, daily } }
}

/** Today's piece at the learner's level. */
export function dailySight(day: string, level: number): NoteLesson {
  return sightLesson(SIGHT_DAILY_ID, level, `${day}-${level}`, 'Günün Deşifresi', true)
}

/** The practice pieces of a level, the same every time. */
export function practiceSight(level: number): NoteLesson[] {
  return Array.from({ length: SIGHT_PRACTICE }, (_, i) =>
    sightLesson(`sight-${level}-${i + 1}`, level, `practice-${level}-${i + 1}`, `Deşifre ${level}.${i + 1}`, false),
  )
}
