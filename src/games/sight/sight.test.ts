import { describe, expect, it } from 'vitest'
import { parseScore } from '../etudes/score'
import { lessonPart } from '../songs/song'
import { SIGHT_LEVELS, sightLevel, sightPiece } from './generate'
import { dailySight, NEW_SIGHT, nextSight, practiceSight, SIGHT_GOOD_DAYS } from './lessons'

describe('sight-reading pieces', () => {
  it('parse at every level for many days, with full bars', () => {
    for (const def of SIGHT_LEVELS)
      for (let d = 1; d <= 30; d++) {
        const piece = sightPiece(def, `2026-12-${String(d).padStart(2, '0')}-${def.level}`)
        const score = parseScore(piece.score)
        expect(score.bars).toHaveLength(def.bars)
        // Inside the level's range, ending on the tonic.
        expect(Math.min(...piece.degrees)).toBeGreaterThanOrEqual(def.range[0])
        expect(Math.max(...piece.degrees)).toBeLessThanOrEqual(def.range[1])
        expect(piece.degrees.at(-1)).toBe(0)
      }
  })

  it('move mostly by step', () => {
    let steps = 0
    let moves = 0
    for (let d = 0; d < 20; d++) {
      const { degrees } = sightPiece(sightLevel(1), `day-${d}`)
      for (let i = 1; i < degrees.length; i++) {
        moves++
        if (Math.abs(degrees[i] - degrees[i - 1]) <= 1) steps++
      }
    }
    expect(steps / moves).toBeGreaterThan(0.7)
  })

  it('give the same piece for the same day and a new one the next day', () => {
    const a = dailySight('2026-12-04', 2)
    expect(dailySight('2026-12-04', 2).song).toEqual(a.song)
    expect(dailySight('2026-12-05', 2).song).not.toEqual(a.song)
    expect(a.sight).toEqual({ level: 2, daily: true })
    expect(a.rhythm!.bpm).toBe(sightLevel(2).bpm)
  })

  it('play both hands from the two-hand levels on', () => {
    const one = lessonPart(dailySight('2026-12-04', 1).song!)
    expect(one.notes.every((n) => n.hand === 'right')).toBe(true)
    const two = lessonPart(dailySight('2026-12-04', 7).song!)
    expect(two.notes.some((n) => n.hand === 'left')).toBe(true)
    expect(practiceSight(3).map((l) => l.id)).toEqual(['sight-3-1', 'sight-3-2', 'sight-3-3'])
  })
})

describe('sight-reading level', () => {
  it('goes up after three good days and down after a poor one, counting a day once', () => {
    let p = NEW_SIGHT
    for (let d = 1; d <= SIGHT_GOOD_DAYS; d++) {
      p = nextSight(p, 0.95, false, `2026-12-0${d}`)
      // A second play the same day does not count.
      p = nextSight(p, 0.2, false, `2026-12-0${d}`)
    }
    expect(p).toMatchObject({ level: 2, good: 0, days: SIGHT_GOOD_DAYS })
    p = nextSight(p, 0.5, false, '2026-12-08')
    expect(p.level).toBe(1)
    expect(nextSight(p, 0.95, true, '2026-12-09').level).toBe(1)
  })
})
