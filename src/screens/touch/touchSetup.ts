// What comes before a Dokunuş lesson (the piano gate, the calibration) and the saved touch ranges.

import { useState } from 'react'
import { DEFAULT_RANGE, type TouchRange } from '../../games/touch/dynamics'
import type { NoteLesson } from '../../games/noteHunter/lessons'
import { useMidi } from '../../midi/midiStore'
import { useSettings } from '../../state/settings'

export type TouchStage = 'gate' | 'calibrate' | 'ready'

/** The keyboard a stroke came from, as the key of its saved range. */
export const deviceKey = (device: string | undefined) => device ?? 'midi'

/** The saved range of a keyboard, or the default one. */
export function rangeOf(ranges: Record<string, TouchRange>, device: string | undefined): TouchRange {
  return ranges[deviceKey(device)] ?? DEFAULT_RANGE
}

/** What comes before the lesson: the gate, the calibration, or nothing. */
export function useTouchSetup(lesson: NoteLesson, measuresStrength: boolean) {
  const devices = useMidi((s) => s.devices)
  const ranges = useSettings((s) => s.touchRange)
  const [tried, setTried] = useState(false)
  const [recalibrate, setRecalibrate] = useState(false)
  const device = devices[0]?.name
  const calibrated = !!ranges[deviceKey(device)]
  const stage: TouchStage =
    lesson.piano && !devices.length && !tried
      ? 'gate'
      : measuresStrength && devices.length && (!calibrated || recalibrate)
        ? 'calibrate'
        : 'ready'
  return {
    stage,
    device,
    ranges,
    /** Play on the screen anyway: the strength and the pedal are not judged. */
    tryWithout: () => setTried(true),
    calibrateAgain: () => setRecalibrate(true),
    calibrated: () => setRecalibrate(false),
  }
}
