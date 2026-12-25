import type { TouchRange } from '../games/touch/dynamics'
import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { type Latency, NO_LATENCY } from '../rhythm/calibration'

export type ThemeChoice = 'system' | 'light' | 'dark'

/** The welcome's keyboard answer (`settings.playMode`). */
export type PlayMode = 'piano' | 'small' | 'screen'

interface SettingsState {
  /** Play sound for notes coming from a MIDI keyboard. Digital pianos usually make their own sound. */
  soundForMidi: boolean
  /** The app's example notes (Yankı, memory and ear games, theory cards) sound from a connected digital piano. */
  demoOnPiano: boolean
  /** Play sound for the on-screen and computer keyboards. */
  soundForScreen: boolean
  /** Write the note name on the on-screen keys. */
  showKeyLabels: boolean
  /** Accept the right note in any octave. Helps with small keyboards. */
  ignoreOctave: boolean
  /** Practice without hearts: mistakes never end a lesson. */
  relaxedMode: boolean
  /** İpucu parıltısı: the right key glows when a note waits too long (that answer is not a first-try one). */
  hintGlow: boolean
  /** Short synthesized sounds for right/wrong answers and celebrations. */
  soundEffects: boolean
  /** Düğme sesi: a soft tap when a button is pressed outside the lessons. */
  clickSound: boolean
  /** Seri hatırlatması (Android app): a notification at `hour` o'clock on days nothing was played yet. */
  reminder: { on: boolean; hour: number }
  /** Ses katmanları: in the note games a run of right notes gets a soft accompaniment, layer by layer. */
  musicLayers: boolean
  /** Vibrate on mistakes (Android). */
  vibration: boolean
  /** Read theory cards and quiz questions aloud. */
  narration: boolean
  /** Metronome clicks in rhythm activities. */
  metronome: boolean
  /** Measured delay of each input, subtracted from presses in rhythm activities. */
  latency: Latency
  /** Measured delay per MIDI keyboard (by port name); wins over `latency.midi`. */
  deviceLatency: Record<string, number>
  /** Dokunuş: the softest and loudest stroke measured on each MIDI keyboard (by port name). */
  touchRange: Record<string, TouchRange>
  /** Tempo last played in each rhythm lesson, by lesson id. */
  tempo: Record<string, number>
  /** Études: the written score (the default) or the falling notes of Nota Şelalesi. */
  etudeView: 'score' | 'waterfall'
  /** Görünüm: follow the device ('system') or force the light or dark colours. */
  theme: ThemeChoice
  /**
   * How the learner said they play, in the welcome: a digital piano, a small (25-key) MIDI controller or the
   * screen and computer keys. Null until chosen. The ground for separate piano and screen paths.
   */
  playMode: PlayMode | null
  /** For trying the app out: every lesson open and a note button on every screen. */
  testMode: boolean
  set: (patch: Partial<Omit<SettingsState, 'set'>>) => void
}

export const useSettings = create<SettingsState>()(
  persist(
    (set) => ({
      soundForMidi: false,
      soundForScreen: true,
      demoOnPiano: true,
      showKeyLabels: true,
      ignoreOctave: false,
      relaxedMode: false,
      hintGlow: true,
      soundEffects: true,
      clickSound: true,
      reminder: { on: false, hour: 19 },
      musicLayers: true,
      vibration: true,
      metronome: true,
      narration: true,
      latency: NO_LATENCY,
      deviceLatency: {},
      touchRange: {},
      tempo: {},
      etudeView: 'score',
      theme: 'system',
      playMode: null,
      testMode: false,
      set: (patch) => set(patch),
    }),
    {
      name: 'dpo-settings',
      storage: createJSONStorage(() => localStorage),
      partialize: ({ set: _set, ...rest }) => rest,
    },
  ),
)
