// Dokunuş lessons: a passage read from the staff and played step by step
// (no metronome), judged on how each note is played: strength, legato,
// staccato and the pedal. A meter shows the last stroke against its mark,
// a tip line says what to change. Before it: the piano gate and the
// keyboard's calibration (TouchSetup).

import { useEffect, useMemo, useRef, useState } from 'react'
import { sfx } from '../audio/sfx'
import { Mascot, type MascotMood } from '../components/Mascot'
import { MelodyStaff, type StepState } from '../components/MelodyStaff'
import { type KeyMark, PianoKeyboard } from '../components/PianoKeyboard'
import { paginate } from '../games/melody/session'
import type { NoteLesson } from '../games/noteHunter/lessons'
import type { SessionSummary } from '../games/noteHunter/summary'
import { bandOf, type Dynamic, usesTwoLevels } from '../games/touch/dynamics'
import { touchSteps } from '../games/touch/lessons'
import { touchReport } from '../games/touch/report'
import { type TouchCheck, TouchSession, type TouchStep } from '../games/touch/session'
import { setComputerKeyboardBase } from '../input/computerKeyboard'
import { gameNow, gameTimeout } from '../input/gameClock'
import { subscribe } from '../input/inputBus'
import { pedalDown, subscribePedal } from '../input/pedal'
import { solfegeName } from '../music/notes'
import { HEARTS_PER_LESSON } from '../progress/gamification'
import { useSettings } from '../state/settings'
import { onFinishRequest } from '../testing/finishRequest'
import { PianoGate, TouchCalibration } from './touch/TouchSetup'
import { rangeOf, useTouchSetup } from './touch/touchSetup'

const WRONG_FLASH_MS = 500
/** Time after the last note for its release and pedal to be judged. */
const FINISH_PAUSE_MS = 900

interface Props {
  lesson: NoteLesson
  onFinish: (summary: SessionSummary) => void
  onExit: () => void
}

declare global {
  interface Window {
    __dpoTouch?: TouchSession
  }
}

export function TouchScreen({ lesson, onFinish, onExit }: Props) {
  const steps = useMemo(() => touchSteps(lesson), [lesson])
  const measuresStrength = steps.some((s) => s.dyn || s.hairpin || s.balance)
  const setup = useTouchSetup(lesson, measuresStrength)
  if (setup.stage === 'gate') return <PianoGate lesson={lesson} onTry={setup.tryWithout} onExit={onExit} />
  if (setup.stage === 'calibrate') return <TouchCalibration onDone={setup.calibrated} onExit={onExit} />
  return (
    <TouchPlay
      lesson={lesson}
      steps={steps}
      onFinish={onFinish}
      onExit={onExit}
      onRecalibrate={measuresStrength && setup.device ? setup.calibrateAgain : undefined}
    />
  )
}

/** Where the last stroke landed, against the band its mark asks for. */
function StrengthMeter({ level, mark, two }: { level: number | null; mark: Dynamic | null; two: boolean }) {
  const band = mark ? bandOf(mark, two) : null
  return (
    <div className="touch-meter" data-level={level === null ? '' : level.toFixed(2)} aria-hidden>
      <span className="touch-meter-end">p</span>
      <div className="touch-meter-bar">
        {band && (
          <div
            className="touch-meter-band"
            style={{ left: `${band[0] * 100}%`, width: `${(band[1] - band[0]) * 100}%` }}
          />
        )}
        {level !== null && <div className="touch-meter-dot" style={{ left: `${level * 100}%` }} key={level} />}
      </div>
      <span className="touch-meter-end">f</span>
    </div>
  )
}

const CHECK_PRAISE: Partial<Record<TouchCheck['topic'], string>> = {
  legato: 'Bağlı, çok güzel',
  staccato: 'Kesik ve zıplak',
  'pedal-direct': 'Pedal tam yerinde',
  'pedal-legato': 'Pedal temiz değişti',
  balance: 'Melodi öne çıktı',
  cresc: 'Güçleniyor',
  dim: 'Hafifliyor',
}

function TouchPlay({
  lesson,
  steps,
  onFinish,
  onExit,
  onRecalibrate,
}: Props & { steps: TouchStep[]; onRecalibrate?: () => void }) {
  const { ignoreOctave, showKeyLabels, relaxedMode, touchRange } = useSettings()
  const session = useMemo(
    () =>
      new TouchSession({
        steps,
        hearts: relaxedMode ? undefined : HEARTS_PER_LESSON,
        ignoreOctave,
        range: rangeOf(touchRange, undefined),
        pedalDown: pedalDown(),
      }),
    // The range is set per stroke from its keyboard; a new calibration must not restart the lesson.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [steps, ignoreOctave, relaxedMode],
  )
  const pages = useMemo(() => paginate(session.steps), [session])
  const two = useMemo(() => usesTwoLevels(steps.map((s) => s.dyn)), [steps])
  const [position, setPosition] = useState(0)
  const [hit, setHit] = useState<number[]>([])
  const [wrongKey, setWrongKey] = useState<number | null>(null)
  const [shake, setShake] = useState(0)
  const [tip, setTip] = useState<{ text: string; good: boolean } | null>(null)
  const [last, setLast] = useState<{ level: number | null; mark: Dynamic | null }>({ level: null, mark: null })
  const [pedal, setPedal] = useState(pedalDown())
  const [mood, setMood] = useState<{ mood: MascotMood; pulse: number }>({ mood: 'idle', pulse: 0 })
  const timers = useRef<(() => void)[]>([])
  const onFinishRef = useRef(onFinish)
  useEffect(() => {
    onFinishRef.current = onFinish
  })

  useEffect(() => {
    window.__dpoTouch = session
    return () => void delete window.__dpoTouch
  }, [session])

  useEffect(() => {
    if (mood.mood === 'idle') return
    const t = window.setTimeout(() => setMood((m) => ({ ...m, mood: 'idle' })), 900)
    return () => clearTimeout(t)
  }, [mood.mood, mood.pulse])

  useEffect(() => {
    const later = (fn: () => void, ms: number) => timers.current.push(gameTimeout(fn, ms))
    let finished = false
    const finish = (failed: boolean) => {
      if (finished) return
      finished = true
      session.finish(gameNow())
      onFinishRef.current(touchReport(session.steps, session.records, failed))
    }
    /** Show the newest check: a tip when something was off, a word of praise when not. */
    const show = (checks: TouchCheck[]) => {
      if (!checks.length) return
      const bad = checks.find((c) => c.tip)
      if (bad) {
        setTip({ text: bad.tip!, good: false })
        setMood((m) => ({ mood: 'think', pulse: m.pulse + 1 }))
      } else {
        const praise = checks.map((c) => CHECK_PRAISE[c.topic]).find(Boolean)
        if (praise) setTip({ text: praise, good: true })
        setMood((m) => ({ mood: 'happy', pulse: m.pulse + 1 }))
      }
    }
    const stopFinish = onFinishRequest(() => finish(false))
    const offPedal = subscribePedal((e) => {
      session.pedal(e.down, e.time)
      setPedal(e.down)
    })
    const unsubscribe = subscribe((e) => {
      if (session.done && e.type === 'on') return
      if (e.type === 'off') {
        show(session.release(e.midi, e.time))
        return
      }
      const measured = e.source === 'midi'
      if (measured) session.setRange(rangeOf(useSettings.getState().touchRange, e.device))
      const index = session.position
      const { result, checks } = session.press(e.midi, e.time, measured ? e.velocity : null)
      show(checks)
      if (result === 'partial') setHit((h) => [...h, e.midi])
      else if (result === 'step') {
        setHit([])
        setWrongKey(null)
        setLast({ level: session.records[index].level, mark: session.steps[index].dyn ?? null })
        if (session.done) {
          sfx.correct()
          later(() => finish(false), FINISH_PAUSE_MS)
        }
        setPosition(session.position)
      } else if (result === 'wrong') {
        setWrongKey(e.midi)
        setShake((n) => n + 1)
        sfx.wrong()
        setMood((m) => ({ mood: 'sad', pulse: m.pulse + 1 }))
        later(() => setWrongKey((k) => (k === e.midi ? null : k)), WRONG_FLASH_MS)
        if (session.failed) {
          sfx.fail()
          later(() => finish(true), WRONG_FLASH_MS + 300)
        }
      }
    })
    const pending = timers.current
    return () => {
      unsubscribe()
      offPedal()
      stopFinish()
      pending.forEach((cancel) => cancel())
    }
  }, [session])

  useEffect(() => setComputerKeyboardBase(lesson.keyboard.low), [lesson.keyboard.low])

  const done = position >= session.steps.length
  const pageIndex = Math.max(
    0,
    pages.findLastIndex((p) => p.start <= Math.min(position, session.steps.length - 1)),
  )
  const page = pages[pageIndex]
  const states: StepState[] = page.steps.map((_, i) =>
    page.start + i < position ? 'done' : page.start + i === position ? 'current' : 'todo',
  )
  const current = done ? null : session.steps[position]
  const pendingKeys = current ? current.notes.map((n) => n.midi).filter((m) => !hit.includes(m)) : []
  const title = lesson.touch?.passages[page.steps[0].melody]?.title
  const usesPedal = steps.some((s) => s.pedal)
  const showMeter = steps.some((s) => s.dyn || s.hairpin || s.balance)

  const marks: Partial<Record<number, KeyMark>> = {}
  for (const m of hit) marks[m] = 'correct'
  if (wrongKey !== null) marks[wrongKey] = 'wrong'

  const progress = position / session.steps.length
  const doing = current ? whatToDo(current) : 'Bitti!'

  return (
    <div className="game touch" data-touch={lesson.id}>
      <header className="game-top">
        <button className="icon-btn" onClick={onExit} aria-label="Dersten çık">
          ✕
        </button>
        <div className="progress" role="progressbar" aria-valuenow={Math.round(progress * 100)}>
          <div className="progress-fill" style={{ width: `${progress * 100}%` }} />
        </div>
        {session.hearts !== null ? (
          <span className={`hearts ${shake ? 'hit' : ''}`} key={`h${shake}`} aria-label={`${session.heartsLeft} can`}>
            ❤️ {session.heartsLeft}
          </span>
        ) : (
          <span className="counter">
            {Math.min(position + 1, session.steps.length)}/{session.steps.length}
          </span>
        )}
      </header>

      <div className="prompt-row">
        <Mascot mood={mood.mood} pulse={mood.pulse} size={76} />
        <div>
          <p className="prompt">{title ? `🎶 ${title}` : 'Çal ve dinle'}</p>
          <p className="small muted touch-doing">{doing}</p>
          <div className="touch-chips">
            {usesPedal && (
              <span className="pedal-chip" data-down={pedal || undefined}>
                {pedal ? '🦶 Pedal basılı' : '🦶 Pedal kalkık'}
              </span>
            )}
            {onRecalibrate && (
              <button className="link small" onClick={onRecalibrate} data-recalibrate>
                Gücü yeniden ayarla
              </button>
            )}
          </div>
        </div>
      </div>

      <div
        key={shake}
        className={`staff-wrap melody-wrap touch-wrap ${shake && wrongKey !== null ? 'shake' : ''}`}
        data-pending={pendingKeys.join(' ')}
      >
        <MelodyStaff
          steps={page.steps}
          states={states}
          hit={hit}
          clef={lesson.clef}
          grand={lesson.grand}
          wrong={wrongKey !== null}
          touch
        />
      </div>

      {showMeter && <StrengthMeter level={last.level} mark={last.mark} two={two} />}

      <p className={`feedback ${wrongKey !== null || (tip && !tip.good) ? 'bad' : ''}`} aria-live="polite" data-tip>
        {wrongKey !== null ? `${solfegeName(wrongKey)} değil, tekrar dene` : (tip?.text ?? ' ')}
      </p>

      <PianoKeyboard
        low={lesson.keyboard.low}
        high={lesson.keyboard.high}
        marks={marks}
        showLabels={showKeyLabels}
        focus={pendingKeys}
      />
    </div>
  )
}

/** One line on how to play the current step. */
function whatToDo(step: TouchStep): string {
  const parts: string[] = []
  if (step.dyn) parts.push({ p: 'hafif', mp: 'biraz hafif', mf: 'biraz güçlü', f: 'güçlü' }[step.dyn])
  if (step.hairpin) parts.push(step.hairpin === 'cresc' ? 'öncekinden güçlü' : 'öncekinden hafif')
  if (step.balance) parts.push('sağ el güçlü, sol el hafif')
  if (step.art === 'staccato') parts.push('kısa, hemen bırak')
  if (step.art === 'legato') parts.push('basılı tut, sonrakine bağla')
  if (step.pedal === 'direct') parts.push('pedala birlikte bas')
  if (step.pedal === 'catch') parts.push('çaldıktan sonra pedala bas')
  if (step.pedal === 'change') parts.push('basarken pedalı kaldır, hemen yeniden bas')
  const keys = step.notes.length > 1 ? 'Birlikte bas' : 'Çal'
  return parts.length ? `${keys}: ${parts.join(', ')}` : keys
}
