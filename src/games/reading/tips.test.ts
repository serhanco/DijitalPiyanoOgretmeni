import { describe, expect, it } from 'vitest'
import type { ChordArtItem } from '../theory/quiz'
import { READING_LEVELS } from './lessons'
import { noteName, parseSymbol, readChord, sameChord } from './read'
import { levelOfLesson, READING_TIPS, tipForReport, tipsOf } from './tips'

describe('reading tips', () => {
  it('give every level tips for reading and for playing, with unique ids', () => {
    for (const level of READING_LEVELS) {
      const tips = tipsOf(level.level)
      expect(
        tips.some((t) => t.kind === 'read'),
        `level ${level.level}`,
      ).toBe(true)
      expect(
        tips.some((t) => t.kind === 'play'),
        `level ${level.level}`,
      ).toBe(true)
    }
    const ids = READING_TIPS.flatMap((l) => l.tips.map((t) => `${l.level}:${t.id}`))
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('draw the chords their labels name', () => {
    const primary: Record<string, string> = { I: 'G', IV: 'C/G', V: 'D/F#' }
    let checked = 0
    for (const tip of READING_TIPS.flatMap((l) => l.tips)) {
      if (tip.art?.kind !== 'chords') continue
      for (const item of tip.art.items as ChordArtItem[]) {
        const label = item.label && (primary[item.label] ?? item.label)
        let want = null
        try {
          want = label ? parseSymbol(label) : null
        } catch {
          continue
        }
        if (!want) continue
        const reading = readChord(item.notes, { sixths: item.sixths })
        expect(reading && sameChord(reading, want), `${tip.id}: ${item.notes.map(noteName)} ≠ ${label}`).toBe(true)
        checked++
      }
    }
    expect(checked).toBeGreaterThan(10)
  })

  it('pick a playing tip for a report with reading slips', () => {
    const random = () => 0.3
    expect(tipForReport(3, true, random)?.kind).toBe('play')
    expect(tipForReport(3, false, random)?.kind).toBe('read')
    expect(tipForReport(99, false, random)).toBeNull()
    expect(levelOfLesson('read-5-3')).toBe(5)
    expect(levelOfLesson('read-2-post')).toBe(2)
    expect(levelOfLesson('chord-read-1')).toBeNull()
  })
})
