import { cleanup, render, screen } from '@testing-library/react'
import { useLayoutEffect } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useProfile } from '../state/profile'
import { LastWeekCard } from './WeekSummary'

vi.mock('../progress/history', () => ({
  allCards: () => Promise.resolve([]),
  sessionsSince: () =>
    Promise.resolve([
      {
        lessonId: 'basics-notes-1',
        at: Date.now() - 7 * 86_400_000,
        total: 10,
        firstTry: 8,
        accuracy: 0.8,
        avgReactionMs: 1500,
        stars: 2,
        xp: 20,
        failed: false,
      },
    ]),
}))

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('LastWeekCard', () => {
  it('shows when the profile finishes loading between the first render and its effects', async () => {
    let hydrated = false
    const listeners = new Set<() => void>()
    vi.spyOn(useProfile.persist, 'hasHydrated').mockImplementation(() => hydrated)
    vi.spyOn(useProfile.persist, 'onFinishHydration').mockImplementation((fn) => {
      const listener = () => fn(useProfile.getState())
      listeners.add(listener)
      return () => listeners.delete(listener)
    })
    // Layout effects run after the render and before the card's own effects: the race of a busy machine.
    function FinishLoading() {
      useLayoutEffect(() => {
        hydrated = true
        listeners.forEach((l) => l())
      }, [])
      return null
    }
    render(
      <>
        <LastWeekCard />
        <FinishLoading />
      </>,
    )
    expect(await screen.findByText('Geçen haftan')).toBeTruthy()
  })
})
