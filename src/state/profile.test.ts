import { beforeEach, describe, expect, it } from 'vitest'
import { allCards, recordSession, noteScores, reviewLesson } from '../progress/history'
import { db } from '../progress/db'
import { useProfile } from './profile'

const outcome = {
  lessonId: 'treble-1',
  total: 10,
  firstTry: 8,
  accuracy: 0.8,
  avgReactionMs: 2000,
  stars: 2,
  failed: false,
}

beforeEach(async () => {
  useProfile.setState({
    totalXp: 0,
    streak: { count: 0, best: 0, lastDay: null },
    daily: { day: '', xp: 0 },
    dailyGoal: 30,
    lessonsCompleted: 0,
    lessons: {},
    badges: {},
    quests: null,
    weekly: null,
    pace: {},
    mixDay: null,
    weekSeen: null,
    salon: {},
    ghosts: {},
    costume: null,
    social: { pairWeek: null, medalWeek: null },
    placed: {},
  })
  await Promise.all([db.sessions.clear(), db.noteStats.clear(), db.review.clear()])
})

describe('completeLesson', () => {
  it('adds XP, extends the streak, keeps best stars and reports rewards', () => {
    const day1 = new Date(2026, 9, 7, 10)
    const r1 = useProfile.getState().completeLesson(outcome, day1)
    expect(r1.lessonXp).toBe(16 + 10)
    // Quests completed on the way add their own lines.
    expect(r1.xpGained).toBe(r1.xpLines.reduce((n, l) => n + l.xp, 0))
    expect(r1.streak).toBe(1)
    expect(r1.streakExtended).toBe(true)
    expect(r1.previousBestAccuracy).toBeNull()
    expect(r1.newBadges.map((b) => b.id)).toContain('first-lesson')

    const r2 = useProfile.getState().completeLesson({ ...outcome, stars: 1, accuracy: 0.6, firstTry: 6 }, day1)
    expect(r2.streakExtended).toBe(false)
    expect(r2.previousBestAccuracy).toBe(0.8)
    // 26 + 22 >= 30 (a quest reward can cross it already on the first lesson)
    expect(r1.goalJustReached || r2.goalJustReached).toBe(true)
    expect(useProfile.getState().lessons['treble-1']).toEqual({ bestStars: 2, bestAccuracy: 0.8, plays: 2 })

    const r3 = useProfile.getState().completeLesson(outcome, new Date(2026, 9, 8, 9))
    expect(r3.streak).toBe(2)
    expect(r3.dailyXp).toBe(r3.xpGained)
    expect(r3.lessonXp).toBe(26)
  })

  it('moves the day’s quests on and pays out the finished ones', () => {
    const day = new Date(2026, 9, 7, 10)
    useProfile.getState().ensureQuests(day)
    const before = useProfile.getState().quests!
    expect(before.day).toBe('2026-10-07')
    expect(before.quests).toHaveLength(3)
    // A three-star, flawless first play moves most quests on.
    const r = useProfile.getState().completeLesson({ ...outcome, accuracy: 1, firstTry: 10, stars: 3 }, day)
    const after = useProfile.getState().quests!
    expect(after.quests.map((q) => q.id)).toEqual(before.quests.map((q) => q.id))
    for (const step of r.quests.steps.filter((s) => s.completed))
      expect(r.xpLines.map((l) => l.label)).toContain(
        step.def.id.startsWith('week') ? `Haftalık meydan okuma: ${step.def.title}` : `Görev: ${step.def.title}`,
      )
    expect(r.quests.steps.length).toBeGreaterThan(0)
    // Only units already open give quests: on day one no ear or song quests.
    expect(after.quests.some((q) => q.id === 'ear-2' || q.id === 'song-1')).toBe(false)
  })

  it('does not count a failed lesson as completed', () => {
    useProfile.getState().completeLesson({ ...outcome, failed: true, stars: 0 })
    const s = useProfile.getState()
    expect(s.lessonsCompleted).toBe(0)
    expect(s.lessons['treble-1'].bestStars).toBe(0)
  })
})

describe('Yerleştirme sınavı', () => {
  it('opens lessons without stars and pays a fixed reward', () => {
    useProfile.getState().place(['treble-1', 'treble-2'], new Date(2026, 11, 5))
    useProfile.getState().place(['treble-2', 'treble-train-1'], new Date(2026, 11, 6))
    const { placed, lessons } = useProfile.getState()
    expect(Object.keys(placed)).toEqual(['treble-1', 'treble-2', 'treble-train-1'])
    expect(placed['treble-2']).toBe(new Date(2026, 11, 5).getTime())
    expect(lessons['treble-1']).toBeUndefined()
    const reward = useProfile.getState().completeLesson({
      ...outcome,
      lessonId: 'placement',
      firstTry: 60,
      total: 70,
      placement: true,
      kind: 'placement',
    })
    expect(reward.lessonXp).toBe(20)
    expect(useProfile.getState().lessons.placement).toBeUndefined()
  })
})

describe('Oyun Salonu', () => {
  const game = {
    ...outcome,
    lessonId: 'salon-bird-sol',
    kind: 'bird' as const,
    failed: true,
    stars: 0,
    salon: { score: 14, combo: 6 },
  }

  it('keeps a record instead of stars and leaves the pace alone', () => {
    const first = useProfile.getState().completeLesson(game, new Date(2026, 9, 18))
    expect(first.record).toEqual({ score: 14, combo: 6, before: 0, isNew: true })
    const s = useProfile.getState()
    expect(s.salon['salon-bird-sol']).toEqual({ best: 14, bestCombo: 6, plays: 1 })
    expect(s.lessons['salon-bird-sol']).toBeUndefined()
    expect(s.pace['salon-bird-sol']).toBeUndefined()
    // Only the first-try notes earn XP: an endless game always ends with the hearts gone.
    expect(first.xpLines.map((l) => l.label)).toContain('İlk denemede doğru notalar')
    expect(first.xpLines.map((l) => l.label)).not.toContain('Ders tamamlandı')
  })

  it('says when the record was not beaten', () => {
    useProfile.getState().completeLesson(game, new Date(2026, 9, 18))
    const second = useProfile
      .getState()
      .completeLesson({ ...game, salon: { score: 9, combo: 3 } }, new Date(2026, 9, 18))
    expect(second.record).toEqual({ score: 9, combo: 3, before: 14, isNew: false })
    expect(useProfile.getState().salon['salon-bird-sol']).toEqual({ best: 14, bestCombo: 6, plays: 2 })
  })
})

describe('Hayalet', () => {
  const run = (score: number) => ({ by: 'second' as const, points: [1, score], score })
  const game = { ...outcome, lessonId: 'salon-bird-sol', kind: 'bird' as const, salon: { score: 5, combo: 2 } }

  it('keeps the best run to race next time', () => {
    const first = useProfile.getState().completeLesson({ ...game, ghost: run(5) }, new Date(2026, 9, 18))
    // The first run has no ghost to race: it becomes the ghost.
    expect(first.ghost).toBeUndefined()
    expect(useProfile.getState().ghosts['salon-bird-sol'].score).toBe(5)
    const worse = useProfile.getState().completeLesson({ ...game, ghost: run(3) }, new Date(2026, 9, 18))
    expect(worse.ghost).toEqual({ before: 5, beaten: false })
    expect(useProfile.getState().ghosts['salon-bird-sol'].score).toBe(5)
    const better = useProfile.getState().completeLesson({ ...game, ghost: run(8) }, new Date(2026, 9, 18))
    expect(better.ghost).toEqual({ before: 5, beaten: true })
    expect(useProfile.getState().ghosts['salon-bird-sol'].score).toBe(8)
  })

  it('keeps nothing from a test finish', () => {
    useProfile.getState().completeLesson({ ...game, ghost: run(5) }, new Date(2026, 9, 18), false)
    expect(useProfile.getState().ghosts['salon-bird-sol']).toBeUndefined()
  })
})

describe('smart learning', () => {
  it('pays the mix bonus once a day and keeps no stars for the mix', () => {
    const day = new Date(2026, 9, 7, 10)
    const mix = { ...outcome, lessonId: 'mix', kind: 'mix' as const }
    const r1 = useProfile.getState().completeLesson(mix, day)
    expect(r1.xpLines).toContainEqual({ label: 'Günün karışımı', xp: 15 })
    const r2 = useProfile.getState().completeLesson(mix, day)
    expect(r2.xpLines.map((l) => l.label)).not.toContain('Günün karışımı')
    expect(useProfile.getState().lessons.mix).toBeUndefined()
    const r3 = useProfile.getState().completeLesson(mix, new Date(2026, 9, 8, 10))
    expect(r3.xpLines.map((l) => l.label)).toContain('Günün karışımı')
  })

  it('moves an arcade lesson’s pace with how the game went', () => {
    const bird = { ...outcome, lessonId: 'treble-bird', kind: 'bird' as const }
    const r1 = useProfile.getState().completeLesson({ ...bird, accuracy: 1, firstTry: 10, stars: 3 })
    expect(r1.pace).toEqual({ from: 1, to: 1.1 })
    expect(useProfile.getState().pace['treble-bird']).toBe(1.1)
    const r2 = useProfile.getState().completeLesson(bird)
    expect(r2.pace).toBeUndefined()
    useProfile.getState().completeLesson({ ...bird, failed: true, stars: 0 })
    expect(useProfile.getState().pace['treble-bird']).toBe(1)
    // Other kinds have no pace; a test finish keeps none.
    useProfile.getState().completeLesson({ ...outcome, accuracy: 1, firstTry: 10, stars: 3, kind: 'drill' })
    useProfile.getState().completeLesson({ ...bird, accuracy: 1, firstTry: 10, stars: 3 }, new Date(), false)
    expect(useProfile.getState().pace).toEqual({ 'treble-bird': 1 })
  })

  it('stores review cards and moves them between boxes', async () => {
    const r = {
      key: 'note:treble:60',
      label: 'Do4',
      data: { kind: 'note' as const, clef: 'treble' as const, midi: 60 },
      shown: 3,
      accuracy: 1,
    }
    const day1 = new Date(2026, 9, 7, 10)
    expect(await reviewLesson([r], day1)).toEqual([expect.objectContaining({ from: null, to: 2, due: '2026-10-09' })])
    // Not due yet: played well again, it stays.
    expect((await reviewLesson([r], new Date(2026, 9, 8)))[0]).toMatchObject({ from: 2, to: 2 })
    // A trial only works the move out.
    expect((await reviewLesson([r], new Date(2026, 9, 20), false))[0]).toMatchObject({ from: 2, to: 3 })
    expect((await allCards())[0]).toMatchObject({ box: 2, shown: 6 })
    expect((await reviewLesson([{ ...r, accuracy: 0.3 }], new Date(2026, 9, 20)))[0]).toMatchObject({ to: 1 })
  })
})

describe('history', () => {
  it('accumulates per-note stats across sessions', async () => {
    const perNote = [
      {
        midi: 60,
        clef: 'treble' as const,
        shown: 2,
        firstTry: 1,
        accuracy: 0.5,
        avgReactionMs: 1000,
        confusedWith: [],
      },
      { midi: 62, clef: 'treble' as const, shown: 1, firstTry: 0, accuracy: 0, avgReactionMs: null, confusedWith: [] },
      { midi: 60, clef: 'bass' as const, shown: 1, firstTry: 0, accuracy: 0, avgReactionMs: null, confusedWith: [] },
    ]
    const row = { ...outcome, at: 1, xp: 26 }
    await recordSession(row, perNote)
    await recordSession({ ...row, at: 2 }, perNote)
    const scores = await noteScores('treble')
    expect(scores).toEqual([
      { midi: 60, shown: 4, firstTry: 2, avgReactionMs: 1000 },
      { midi: 62, shown: 2, firstTry: 0, avgReactionMs: null },
    ])
    // Middle C read on the bass staff is kept apart.
    expect(await noteScores('bass')).toEqual([{ midi: 60, shown: 2, firstTry: 0, avgReactionMs: null }])
    expect(await db.sessions.count()).toBe(2)
  })
})

describe('friends rewards', () => {
  it('gives the shared quest chest once a week, with its badge', () => {
    const now = new Date(2026, 9, 23, 10)
    const give = () => useProfile.getState().socialReward('pair', '2026-W43', 30, 'team-player', now)
    expect(give()).toBe(true)
    expect(give()).toBe(false)
    const s = useProfile.getState()
    expect([s.totalXp, s.daily.xp, !!s.badges['team-player']]).toEqual([30, 30, true])
    expect(useProfile.getState().socialReward('medal', '2026-W42', 20, undefined, now)).toBe(true)
    expect(useProfile.getState().totalXp).toBe(50)
  })
})
