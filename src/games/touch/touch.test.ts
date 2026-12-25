import { describe, expect, it } from 'vitest'
import { DEFAULT_RANGE, judgeDynamic, levelOf, rangeFrom } from './dynamics'
import { DragonGame, dragonReport, PATIENCE_MS, treasureRun, WAKE_MAX } from './dragon'
import { touchReport } from './report'
import { TouchSession, type TouchStep } from './session'

const range = { soft: 0.2, loud: 0.8 }
/** The velocity that gives a level inside `range`. */
const vel = (level: number) => range.soft + level * (range.loud - range.soft)
const step = (midi: number, extra: Partial<TouchStep> = {}): TouchStep => ({
  melody: 0,
  notes: [{ midi, clef: 'treble' }],
  ...extra,
})

describe('dynamics', () => {
  it('calibrate from the median strokes, refusing a range too narrow', () => {
    expect(rangeFrom([0.2, 0.25, 0.9], [0.8, 0.85, 0.9])).toEqual({ soft: 0.25, loud: 0.85 })
    expect(rangeFrom([0.5, 0.5, 0.5], [0.55, 0.6, 0.6])).toBeNull()
    expect(levelOf(0.25, { soft: 0.25, loud: 0.85 })).toBe(0)
    expect(levelOf(1, DEFAULT_RANGE)).toBe(1)
  })

  it('judge a level against its band, with wider bands for p and f alone', () => {
    expect(judgeDynamic(0.1, 'p', false)).toEqual({ score: 1, dir: null })
    expect(judgeDynamic(0.4, 'p', false).dir).toBe('softer')
    expect(judgeDynamic(0.4, 'p', true).score).toBe(1)
    expect(judgeDynamic(0.4, 'f', false)).toEqual({ score: 0, dir: 'louder' })
    expect(judgeDynamic(0.6, 'mf', false).score).toBe(1)
  })
})

describe('TouchSession', () => {
  it('judges p and f strokes against the calibrated range', () => {
    const s = new TouchSession({ steps: [step(60, { dyn: 'p' }), step(62, { dyn: 'f' })], range })
    const a = s.press(60, 0, vel(0.1))
    expect(a.result).toBe('step')
    expect(a.checks).toEqual([{ topic: 'p', score: 1, tip: undefined }])
    const b = s.press(62, 500, vel(0.2))
    expect(b.checks.find((c) => c.topic === 'f')!.score).toBe(0)
    expect(b.checks.find((c) => c.topic === 'f')!.tip).toMatch(/güçlü/)
  })

  it('skips the strength when it cannot be measured', () => {
    const s = new TouchSession({ steps: [step(60, { dyn: 'p' })], range })
    expect(s.press(60, 0, null).checks).toEqual([])
    s.finish(1000)
    expect(touchReport(s.steps, s.records, false).accuracy).toBe(1)
  })

  it('wants each crescendo step louder than the one before', () => {
    const steps = [step(60, { dyn: 'p' }), step(62, { hairpin: 'cresc' }), step(64, { hairpin: 'cresc' })]
    const s = new TouchSession({ steps, range })
    s.press(60, 0, vel(0.1))
    expect(s.press(62, 400, vel(0.3)).checks[0]).toMatchObject({ topic: 'cresc', score: 1 })
    expect(s.press(64, 800, vel(0.1)).checks[0]).toMatchObject({ topic: 'cresc', score: 0 })
  })

  it('wants the melody over its accompaniment', () => {
    const balance: TouchStep = {
      melody: 0,
      notes: [
        { midi: 48, clef: 'bass' },
        { midi: 64, clef: 'treble' },
      ],
      balance: true,
    }
    const s = new TouchSession({ steps: [balance, { ...balance }], range })
    s.press(48, 0, vel(0.2))
    expect(s.press(64, 10, vel(0.7)).checks[0]).toMatchObject({ topic: 'balance', score: 1 })
    s.press(48, 500, vel(0.6))
    expect(s.press(64, 510, vel(0.6)).checks[0]).toMatchObject({ topic: 'balance', score: 0 })
  })

  it('judges staccato by how long the key was held', () => {
    const steps = [step(60, { art: 'staccato' }), step(62, { art: 'staccato' }), step(64)]
    const s = new TouchSession({ steps, range })
    s.press(60, 0, null)
    s.release(60, 150)
    expect(s.press(62, 400, null).checks).toEqual([{ topic: 'staccato', score: 1, tip: undefined }])
    s.release(62, 1000)
    const checks = s.press(64, 1100, null).checks
    expect(checks[0]).toMatchObject({ topic: 'staccato', score: 0 })
  })

  it('judges legato by the gap or overlap between two keys', () => {
    const steps = [step(60, { art: 'legato' }), step(62, { art: 'legato' }), step(64, { art: 'legato' }), step(65)]
    const s = new TouchSession({ steps, range })
    s.press(60, 0, null)
    // Lifted 20 ms after the next key: joined.
    s.press(62, 500, null)
    expect(s.release(60, 520)).toEqual([{ topic: 'legato', score: 1 }])
    // Lifted 300 ms before the next key: a gap.
    s.release(62, 700)
    expect(s.press(64, 1000, null).checks[0]).toMatchObject({ topic: 'legato', score: 0 })
    // Held 250 ms into the next one: an overlap, half a point.
    s.press(65, 1500, null)
    expect(s.release(64, 1750)[0]).toMatchObject({ topic: 'legato', score: 0.5 })
    s.release(65, 1900)
    s.finish(2000)
    const report = touchReport(s.steps, s.records, false)
    expect(report.perCategory.find((c) => c.id === 'legato')!.accuracy).toBe(0.5)
  })

  it('judges the direct pedal: down with the keys, up before the next', () => {
    const steps = [step(60, { pedal: 'direct' }), step(62, { pedal: 'direct' }), step(64)]
    const s = new TouchSession({ steps, range })
    s.press(60, 0, 0.5)
    s.pedal(true, 30)
    s.pedal(false, 900)
    s.release(60, 950)
    expect(s.press(62, 1000, 0.5).checks).toEqual([{ topic: 'pedal-direct', score: 1, tip: undefined }])
    // Pressed 600 ms late and never lifted.
    s.pedal(true, 1600)
    expect(s.press(64, 2000, 0.5).checks[0]).toMatchObject({ topic: 'pedal-direct', score: 0 })
  })

  it('judges the legato pedal: lifted as the chord comes, pressed again after', () => {
    const steps = [step(60, { pedal: 'catch' }), step(62, { pedal: 'change' }), step(64, { pedal: 'change' }), step(65)]
    const s = new TouchSession({ steps, range })
    s.press(60, 0, 0.5)
    s.pedal(true, 200)
    s.press(62, 1000, 0.5)
    s.pedal(false, 1040)
    s.pedal(true, 1250)
    const next = s.press(64, 2000, 0.5).checks
    expect(next.find((c) => c.topic === 'pedal-legato')).toEqual({ topic: 'pedal-legato', score: 1, tip: undefined })
    // Lifted 700 ms late.
    s.pedal(false, 2700)
    s.pedal(true, 2800)
    const late = s.press(65, 3000, 0.5).checks.find((c) => c.topic === 'pedal-legato')!
    expect(late.score).toBe(0.5)
    expect(late.tip).toMatch(/geç/)
    const report = touchReport(s.steps, s.records, false)
    expect(report.perCategory.map((c) => c.id)).toEqual(['keys', 'pedal-legato'])
  })

  it('counts a wrong key against the step and the hearts', () => {
    const s = new TouchSession({ steps: [step(60), step(62)], range, hearts: 1 })
    expect(s.press(61, 0, null).result).toBe('wrong')
    expect(s.failed).toBe(true)
    const report = touchReport(s.steps, s.records, true)
    expect(report.stars).toBe(0)
  })
})

describe('Uyuyan Ejderha', () => {
  it('sneaks on p, strikes the gong on f, and wakes after three stirs', () => {
    const treasures = [
      { midi: 60, dyn: 'p' as const },
      { midi: 62, dyn: 'f' as const },
      ...Array.from({ length: WAKE_MAX }, () => ({ midi: 64, dyn: 'p' as const })),
    ]
    const g = new DragonGame({ treasures, range, hearts: 3 })
    g.show(0)
    expect(g.press(61, 100, vel(0.1))[0].type).toBe('wrong')
    expect(g.press(60, 200, vel(0.1))[0].type).toBe('sneak')
    expect(g.press(62, 400, vel(0.9))[0].type).toBe('gong')
    expect(g.gongs).toBe(1)
    expect(g.press(64, 600, vel(0.9))[0]).toMatchObject({ type: 'stir', wake: 1 })
    g.press(64, 800, vel(0.9))
    const last = g.press(64, 1000, vel(0.9))
    expect(last.map((e) => e.type)).toEqual(['awake', 'done'])
    expect(g.heartsLeft).toBe(2)
    const report = dragonReport(g)
    expect(report.perCategory.find((c) => c.id === 'p')!.accuracy).toBeCloseTo(1 / 4)
    expect(report.touch!.tips[0]).toMatch(/parmak ucuyla/)
  })

  it('costs a heart when a treasure waits too long', () => {
    const g = new DragonGame({ treasures: [{ midi: 60, dyn: 'p' }], range, hearts: 3, pace: 2 })
    g.show(0)
    expect(g.update(PATIENCE_MS / 2 - 1)).toEqual([])
    expect(g.update(PATIENCE_MS / 2).map((e) => e.type)).toEqual(['timeout', 'done'])
    expect(g.heartsLeft).toBe(2)
  })

  it('never asks the same mark three times in a row', () => {
    let seed = 1
    const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646
    const run = treasureRun([60, 62, 64], ['p', 'f'], 40, random)
    for (let i = 2; i < run.length; i++)
      expect(run[i].dyn === run[i - 1].dyn && run[i].dyn === run[i - 2].dyn).toBe(false)
  })
})
