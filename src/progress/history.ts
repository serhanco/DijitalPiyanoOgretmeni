import type { NoteStat } from '../games/noteHunter/summary'
import type { Clef } from '../music/notes'
import type { NoteScore } from './curriculum'
import { db, noteStatKey, type NoteStatRow, type SessionRow } from './db'
import { applyResults, type Card, type CardMove, type CardResult } from './srs'
import { dayKey } from './gamification'

/** Store a finished session and add its per-note results (per staff) to the running totals. */
export async function recordSession(row: Omit<SessionRow, 'id'>, perNote: NoteStat[]): Promise<void> {
  await db.transaction('rw', db.sessions, db.noteStats, async () => {
    await db.sessions.add({ ...row }) // copy: Dexie writes the new id onto the object
    for (const n of perNote) {
      const { clef } = n
      const key = noteStatKey(clef, n.midi)
      const prev = await db.noteStats.get(key)
      const reactions = n.avgReactionMs !== null ? n.firstTry : 0
      const next: NoteStatRow = {
        key,
        clef,
        midi: n.midi,
        shown: (prev?.shown ?? 0) + n.shown,
        firstTry: (prev?.firstTry ?? 0) + n.firstTry,
        reactionMsTotal: (prev?.reactionMsTotal ?? 0) + (n.avgReactionMs ?? 0) * reactions,
        reactionCount: (prev?.reactionCount ?? 0) + reactions,
        lastSeen: row.at,
      }
      await db.noteStats.put(next)
    }
  })
}

export async function noteScores(clef: Clef): Promise<(NoteScore & { avgReactionMs: number | null })[]> {
  const rows = await db.noteStats.where('clef').equals(clef).toArray()
  return rows
    .map((r) => ({
      midi: r.midi,
      shown: r.shown,
      firstTry: r.firstTry,
      avgReactionMs: r.reactionCount ? r.reactionMsTotal / r.reactionCount : null,
    }))
    .sort((a, b) => a.midi - b.midi)
}

export async function recentSessions(limit = 10): Promise<SessionRow[]> {
  return db.sessions.orderBy('at').reverse().limit(limit).toArray()
}

/** Earlier sessions of one lesson, oldest first, for the progress chart. */
export async function lessonHistory(lessonId: string, limit = 10): Promise<SessionRow[]> {
  const rows = await db.sessions.where('lessonId').equals(lessonId).sortBy('at')
  return rows.slice(-limit)
}

/** The latest rhythm sessions (they carry timing), newest first. */
export async function rhythmSessions(limit = 12): Promise<SessionRow[]> {
  return db.sessions
    .orderBy('at')
    .reverse()
    .filter((s) => s.timing !== undefined)
    .limit(limit)
    .toArray()
}

/**
 * Akor Okuma Atölyesi: the average reading time of the last `limit` reading lessons (each lesson's own
 * average), or null before the first one.
 */
export async function readingSpeed(limit = 5): Promise<number | null> {
  const rows = await db.sessions
    .orderBy('at')
    .reverse()
    .filter((s) => s.kind === 'reading' && s.avgReactionMs !== null)
    .limit(limit)
    .toArray()
  return rows.length ? rows.reduce((a, r) => a + r.avgReactionMs!, 0) / rows.length : null
}

/** Every spaced-repetition card. */
export async function allCards(): Promise<Card[]> {
  return db.review.toArray()
}

/** Moves the cards a lesson played to their new boxes (`save: false` only works the moves out). */
export async function reviewLesson(results: CardResult[], now: Date, save = true): Promise<CardMove[]> {
  if (!results.length) return []
  return db.transaction('rw', db.review, async () => {
    const keys = [...new Set(results.map((r) => r.key))]
    const rows = await db.review.bulkGet(keys)
    const stored = new Map(rows.flatMap((c) => (c ? [[c.key, c] as const] : [])))
    const { cards, moves } = applyResults(stored, results, dayKey(now), now.getTime())
    if (save) await db.review.bulkPut(cards)
    return moves
  })
}

/** Sessions since `at` (epoch ms), oldest first. */
export async function sessionsSince(at: number): Promise<SessionRow[]> {
  return db.sessions.where('at').aboveOrEqual(at).sortBy('at')
}
