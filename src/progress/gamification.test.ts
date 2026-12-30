import { describe, expect, it } from 'vitest'
import {
  type BadgeContext,
  currentStreak,
  dayKey,
  extendStreak,
  type LessonOutcome,
  levelFromXp,
  newlyEarnedBadges,
  sumXp,
  xpFor,
} from './gamification'

const outcome = (o: Partial<LessonOutcome> = {}): LessonOutcome => ({
  lessonId: 'treble-1',
  total: 10,
  firstTry: 10,
  accuracy: 1,
  avgReactionMs: 900,
  stars: 3,
  failed: false,
  ...o,
})

describe('xpFor', () => {
  it('rewards correct notes, completion, perfection and speed', () => {
    const lines = xpFor(outcome())
    expect(lines.map((l) => l.label)).toEqual([
      'İlk denemede doğru notalar',
      'Ders tamamlandı',
      'Hatasız ders',
      'Hız bonusu',
    ])
    expect(sumXp(lines)).toBe(20 + 10 + 10 + 5)
  })

  it('gives only per-note XP when the hearts ran out', () => {
    expect(sumXp(xpFor(outcome({ failed: true, firstTry: 3, accuracy: 0.3 })))).toBe(6)
  })

  it('skips the speed bonus for slow answers', () => {
    expect(xpFor(outcome({ avgReactionMs: 2500 })).map((l) => l.label)).not.toContain('Hız bonusu')
  })

  it('names the per-note XP after timing in rhythm lessons', () => {
    expect(xpFor(outcome({ rhythm: true }))[0].label).toBe('Vuruşunda çalınan notalar')
  })
})

describe('levelFromXp', () => {
  it('starts at level 1 and grows', () => {
    expect(levelFromXp(0)).toEqual({ level: 1, intoLevel: 0, needed: 50 })
    expect(levelFromXp(49).level).toBe(1)
    expect(levelFromXp(50)).toEqual({ level: 2, intoLevel: 0, needed: 75 })
    expect(levelFromXp(125).level).toBe(3)
  })
})

describe('streak', () => {
  const empty = { count: 0, best: 0, lastDay: null }

  it('counts consecutive days and resets after a gap', () => {
    let s = extendStreak(empty, '2026-10-07')
    expect(s.count).toBe(1)
    s = extendStreak(s, '2026-10-07')
    expect(s.count).toBe(1)
    s = extendStreak(s, '2026-10-08')
    expect(s.count).toBe(2)
    s = extendStreak(s, '2026-10-10')
    expect(s).toEqual({ count: 1, best: 2, lastDay: '2026-10-10' })
  })

  it('works across month and year ends', () => {
    expect(extendStreak({ count: 4, best: 4, lastDay: '2026-12-31' }, '2027-01-01').count).toBe(5)
  })

  it('shows 0 once a day was missed', () => {
    const s = { count: 5, best: 5, lastDay: '2026-10-07' }
    expect(currentStreak(s, '2026-10-08')).toBe(5)
    expect(currentStreak(s, '2026-10-09')).toBe(0)
  })

  it('uses the local calendar day', () => {
    expect(dayKey(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05')
  })
})

describe('badges', () => {
  const ctx = {
    totalXp: 120,
    streak: 3,
    lessonsCompleted: 1,
    outcome: outcome(),
    threeStarLessons: ['a'],
    allTrebleLessonIds: ['a', 'b'],
    allBassLessonIds: ['c'],
  }

  it('awards new badges only once', () => {
    const ids = newlyEarnedBadges(ctx, []).map((b) => b.id)
    expect(ids).toEqual(expect.arrayContaining(['first-lesson', 'perfect', 'speedy', 'streak-3', 'xp-100']))
    expect(ids).not.toContain('treble-master')
    expect(newlyEarnedBadges(ctx, ids)).toEqual([])
  })

  it('awards the ear badges for their lessons only', () => {
    const ids = (o: Partial<ReturnType<typeof outcome>>) =>
      newlyEarnedBadges({ ...ctx, outcome: { ...outcome(), ...o } }, []).map((b) => b.id)
    expect(ids({ lessonId: 'ear-int-2', stars: 3 })).toContain('sharp-ear')
    expect(ids({ lessonId: 'ear-final', stars: 3 })).toContain('detective')
    expect(ids({ lessonId: 'ear-song-1', stars: 3 })).not.toContain('song-memory')
    expect(ids({ lessonId: 'ear-song-1', stars: 2, songLearned: true })).toContain('song-memory')
  })

  it('awards the song badges', () => {
    const ids = (o: Partial<ReturnType<typeof outcome>>) =>
      newlyEarnedBadges({ ...ctx, outcome: { ...outcome(), ...o } }, []).map((b) => b.id)
    expect(ids({ lessonId: 'song-mary-wait', song: 'wait', songHands: 'right', stars: 1 })).toContain('first-song')
    expect(ids({ lessonId: 'song-intro', stars: 3 })).not.toContain('first-song')
    expect(ids({ lessonId: 'song-ode-both-wait', song: 'wait', songHands: 'both', stars: 3 })).not.toContain(
      'two-hand-song',
    )
    expect(ids({ lessonId: 'song-ode-both', song: 'tempo', songHands: 'both', stars: 3 })).toContain('two-hand-song')
    expect(ids({ lessonId: 'song-concert', song: 'tempo', songHands: 'both', stars: 3 })).toContain('concert')
  })

  it('awards the treble master badge when every lesson has 3 stars', () => {
    const ids = newlyEarnedBadges({ ...ctx, threeStarLessons: ['a', 'b'] }, []).map((b) => b.id)
    expect(ids).toContain('treble-master')
    expect(ids).not.toContain('bass-master')
  })

  it('awards the Akor Gözü and Kalıp Avcısı badges for their levels of the Atölye', () => {
    expect(newlyEarnedBadges({ ...ctx, readingLevelsDone: [1, 2] }, []).map((b) => b.id)).not.toContain('chord-eye')
    expect(newlyEarnedBadges({ ...ctx, readingLevelsDone: [1, 2, 3] }, []).map((b) => b.id)).toContain('chord-eye')
    const four = newlyEarnedBadges({ ...ctx, readingLevelsDone: [1, 2, 3, 4] }, []).map((b) => b.id)
    expect(four).not.toContain('pattern-hunter')
    const five = newlyEarnedBadges({ ...ctx, readingLevelsDone: [1, 2, 3, 4, 5] }, []).map((b) => b.id)
    expect(five).toContain('pattern-hunter')
  })

  it('awards Renk Ustası for the renkli akorlar and Bach Okuru for both of Bach’s chord maps', () => {
    const ids = (c: Partial<BadgeContext>) => newlyEarnedBadges({ ...ctx, ...c }, []).map((b) => b.id)
    expect(ids({ readingLevelsDone: [8] })).not.toContain('colour-master')
    expect(ids({ readingLevelsDone: [9] })).toContain('colour-master')
    expect(ids({ readingStarred: ['read-10-1'] })).not.toContain('bach-reader')
    expect(ids({ readingStarred: ['read-10-1', 'read-10-2'] })).toContain('bach-reader')
  })

  it('awards Postacı for 30 envelopes in a row and Işık Hızı for 25 chords in a minute', () => {
    const ids = (o: Partial<LessonOutcome>) => newlyEarnedBadges({ ...ctx, outcome: outcome(o) }, []).map((b) => b.id)
    expect(ids({ post: { streak: 29, read: 40, sprint: false } })).not.toContain('postman')
    expect(ids({ post: { streak: 30, read: 40, sprint: false } })).toContain('postman')
    // A minute's run is not a postman's run.
    expect(ids({ post: { streak: 30, read: 30, sprint: true } })).not.toContain('postman')
    expect(ids({ post: { streak: 10, read: 24, sprint: true } })).not.toContain('light-speed')
    expect(ids({ post: { streak: 10, read: 25, sprint: true } })).toContain('light-speed')
    expect(ids({ post: { streak: 10, read: 40, sprint: false } })).not.toContain('light-speed')
    expect(xpFor(outcome({ post: { streak: 1, read: 1, sprint: false }, golden: 2 })).map((l) => l.label)).toContain(
      'Altın zarflar',
    )
  })

  it('awards the two-hand and bartender badges for their lessons', () => {
    const two = newlyEarnedBadges({ ...ctx, outcome: outcome({ lessonId: 'grand-hands-1', stars: 2 }) }, [])
    expect(two.map((b) => b.id)).toContain('two-hands')
    const bar = newlyEarnedBadges({ ...ctx, outcome: outcome({ lessonId: 'grand-bar-1', accuracy: 0.95 }) }, [])
    expect(bar.map((b) => b.id)).toContain('bartender')
    expect(newlyEarnedBadges(ctx, []).map((b) => b.id)).not.toContain('two-hands')
  })
})
