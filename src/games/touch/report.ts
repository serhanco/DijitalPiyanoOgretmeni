// The report of a Dokunuş lesson: the keys, then each kind of touch asked for
// (dynamics, legato, staccato, pedal) with how well it went, the strength of
// every stroke against its mark and the tips that came up most.

import { type CategoryStat, type SessionSummary, starsFor } from '../noteHunter/summary'
import type { Dynamic } from './dynamics'
import { type TouchCheck, type TouchRecord, type TouchStep, TOUCH_TOPICS, type TouchTopic } from './session'

export interface TouchSummary {
  /** Each step's level (0..1), null when not measured. */
  levels: (number | null)[]
  /** Each step's written dynamic, when it had one. */
  marks: (Dynamic | null)[]
  /** The tips that came up most, most frequent first. */
  tips: string[]
  /** False when nothing could be measured (played on the screen or the computer keys). */
  measured: boolean
  /** Uyuyan Ejderha: the dragon never woke and nothing timed out. */
  calm?: boolean
}

/** A step with a wrong key first counts half. */
const WRONG_FACTOR = 0.5

export function stepScore(rec: TouchRecord): number {
  const touch = rec.checks.length ? rec.checks.reduce((s, c) => s + c.score, 0) / rec.checks.length : 1
  return rec.wrong.length ? touch * WRONG_FACTOR : touch
}

export function touchTopics(steps: TouchStep[], records: TouchRecord[]): CategoryStat[] {
  const played = records.slice(0, steps.length).filter((r) => r.start !== null)
  const checks: TouchCheck[] = [
    ...played.map((r) => ({ topic: 'keys' as TouchTopic, score: r.wrong.length ? 0 : 1 })),
    ...played.flatMap((r) => r.checks),
  ]
  const order = Object.keys(TOUCH_TOPICS) as TouchTopic[]
  return order.flatMap((topic): CategoryStat[] => {
    const of = checks.filter((c) => c.topic === topic)
    if (!of.length) return []
    return [
      {
        id: topic,
        label: TOUCH_TOPICS[topic],
        shown: of.length,
        firstTry: of.filter((c) => c.score >= 1).length,
        accuracy: of.reduce((s, c) => s + c.score, 0) / of.length,
      },
    ]
  })
}

export function topTips(records: TouchRecord[], count = 3): string[] {
  const counts = new Map<string, number>()
  for (const r of records) for (const c of r.checks) if (c.tip) counts.set(c.tip, (counts.get(c.tip) ?? 0) + 1)
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, count)
    .map(([tip]) => tip)
}

export function touchReport(steps: TouchStep[], records: TouchRecord[], failed: boolean): SessionSummary {
  const played = records.filter((r) => r.start !== null)
  const accuracy = played.length ? played.reduce((s, r) => s + stepScore(r), 0) / played.length : 0
  const perCategory = touchTopics(steps, records)
  const firstTry = played.filter((r) => !r.wrong.length).length
  const tips = topTips(played)
  const measured = played.some((r) => r.level !== null)
  const weakest = [...perCategory].filter((c) => c.id !== 'keys').sort((a, b) => a.accuracy - b.accuracy)[0]
  const message = failed
    ? 'Canların bitti. Yavaşça, her notayı dinleyerek bir daha dene.'
    : accuracy >= 0.9
      ? 'Çok güzel bir dokunuş! Piyano senin elinde şarkı söylüyor.'
      : weakest && weakest.accuracy < 0.75
        ? `En çok "${weakest.label}" üzerinde çalış.`
        : 'İyi gidiyor. Dokunuşun her derste biraz daha inceliyor.'
  return {
    failed,
    total: played.length,
    firstTry,
    accuracy,
    avgReactionMs: null,
    totalMistakes: played.reduce((n, r) => n + r.wrong.length, 0),
    stars: failed ? 0 : starsFor(accuracy),
    perNote: [],
    perCategory,
    weakest: [],
    message,
    touch: {
      levels: steps.map((_, i) => records[i]?.level ?? null).slice(0, played.length),
      marks: steps.map((s) => s.dyn ?? null).slice(0, played.length),
      tips,
      measured,
    },
  }
}
