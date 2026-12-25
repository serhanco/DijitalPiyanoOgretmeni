import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useMidi } from '../midi/midiStore'
import { useProfile } from '../state/profile'
import { useSettings } from '../state/settings'
import { Greeting } from './Greeting'
import { Welcome } from './Welcome'

afterEach(cleanup)

describe('Greeting', () => {
  afterEach(() => vi.useRealTimers())

  it('says hello to a new learner even late at night', () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 11, 25, 2, 30))
    useProfile.setState({ lessonsCompleted: 0 })
    render(<Greeting />)
    expect(screen.getByText(/Merhaba, ben Notiş/)).toBeInTheDocument()
  })

  it('lets Notiş sleep at night once lessons were played', () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 11, 25, 2, 30))
    useProfile.setState({ lessonsCompleted: 3 })
    render(<Greeting />)
    expect(screen.getByText(/Geç oldu/)).toBeInTheDocument()
  })
})

describe('Welcome keyboard question', () => {
  beforeEach(() => {
    useSettings.setState({ playMode: null, ignoreOctave: false })
    useMidi.setState({ devices: [], status: 'idle' as never })
  })

  const toKeyboardStep = () => {
    render(<Welcome onDone={() => {}} />)
    fireEvent.click(screen.getByText('Tanıştık!'))
  }

  it('needs an answer before going on, and keeps it', () => {
    toKeyboardStep()
    const next = screen.getByText('Devam')
    expect(next).toBeDisabled()
    fireEvent.click(screen.getByText('Ekran klavyesi'))
    expect(next).toBeEnabled()
    expect(useSettings.getState().playMode).toBe('screen')
  })

  it('takes a connected 25-key controller as the answer', () => {
    useMidi.setState({
      devices: [
        {
          id: 'akai',
          name: 'MPK mini 3',
          manufacturer: 'AKAI',
          keyboard: { id: 'akai-mpk', name: 'Akai', makesSound: false, keys: 25, tip: '' } as never,
        },
      ],
    })
    toKeyboardStep()
    expect(screen.getByText(/Bir klavye bağlı, gördüm/)).toBeInTheDocument()
    fireEvent.click(screen.getByText('Devam'))
    expect(useSettings.getState().playMode).toBe('small')
    expect(useSettings.getState().ignoreOctave).toBe(true)
  })
})
