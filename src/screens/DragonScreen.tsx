// Uyuyan Ejderha: the treasure's note and its dynamic are read from the staff
// (the next few treasures on one page); the dragon sleeps over its gold,
// opens an eye at each stroke too hard for a p, and wakes at the third.
// An f is the gong that sends the bats off. Engine: games/touch/dragon.ts.

import { useEffect, useMemo, useRef, useState } from 'react'
import { sfx } from '../audio/sfx'
import { Mascot, type MascotMood } from '../components/Mascot'
import { MelodyStaff, type StepState } from '../components/MelodyStaff'
import { type KeyMark, PianoKeyboard } from '../components/PianoKeyboard'
import type { NoteLesson } from '../games/noteHunter/lessons'
import type { SessionSummary } from '../games/noteHunter/summary'
import { DragonGame, dragonReport, type DragonEvent, treasureRun, WAKE_MAX } from '../games/touch/dragon'
import type { TouchStep } from '../games/touch/session'
import { setComputerKeyboardBase } from '../input/computerKeyboard'
import { gameNow, gameTimeout } from '../input/gameClock'
import { subscribe } from '../input/inputBus'
import { naturalClef, solfegeName } from '../music/notes'
import { HEARTS_PER_LESSON } from '../progress/gamification'
import { useProfile } from '../state/profile'
import { useSettings } from '../state/settings'
import { onFinishRequest } from '../testing/finishRequest'
import { PianoGate, TouchCalibration } from './touch/TouchSetup'
import { rangeOf, useTouchSetup } from './touch/touchSetup'

interface Props {
  lesson: NoteLesson
  onFinish: (summary: SessionSummary) => void
  onExit: () => void
}

declare global {
  interface Window {
    __dpoDragon?: DragonGame
  }
}

/** Treasures shown on the staff at once. */
const PAGE = 4
const FINISH_PAUSE_MS = 700

export function DragonScreen({ lesson, onFinish, onExit }: Props) {
  const setup = useTouchSetup(lesson, true)
  if (setup.stage === 'gate') return <PianoGate lesson={lesson} onTry={setup.tryWithout} onExit={onExit} />
  if (setup.stage === 'calibrate') return <TouchCalibration onDone={setup.calibrated} onExit={onExit} />
  return <DragonPlay lesson={lesson} onFinish={onFinish} onExit={onExit} />
}

const SAYINGS: Record<DragonEvent['type'], string> = {
  sneak: 'Şşşt… parmak ucunda aldın!',
  gong: 'GONG! Yarasalar kaçtı!',
  stir: 'Ejderha kıpırdadı… daha hafif!',
  weak: 'Gong duyulmadı, yarasalar yerinde. Daha güçlü!',
  awake: 'Ejderha uyandı! Kaç!',
  wrong: 'O tuş değil.',
  timeout: 'Geç kaldın, ejderha esnedi!',
  done: '',
}

function DragonPlay({ lesson, onFinish, onExit }: Props) {
  const { ignoreOctave, showKeyLabels, relaxedMode, touchRange } = useSettings()
  const pace = useProfile((s) => s.pace[lesson.id] ?? 1)
  const game = useMemo(
    () =>
      new DragonGame({
        treasures: treasureRun(lesson.notes, lesson.dragon!.marks, lesson.length),
        range: rangeOf(touchRange, undefined),
        hearts: relaxedMode ? undefined : HEARTS_PER_LESSON,
        pace,
        ignoreOctave,
      }),
    // A new calibration must not restart the game; the range is set per stroke.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [lesson, relaxedMode, ignoreOctave],
  )
  const [, setTick] = useState(0)
  const [say, setSay] = useState<{ text: string; kind: DragonEvent['type'] } | null>(null)
  const [wrongKey, setWrongKey] = useState<number | null>(null)
  const [mood, setMood] = useState<{ mood: MascotMood; pulse: number }>({ mood: 'idle', pulse: 0 })
  const [patience, setPatience] = useState(1)
  const timers = useRef<(() => void)[]>([])
  const onFinishRef = useRef(onFinish)
  useEffect(() => {
    onFinishRef.current = onFinish
  })

  useEffect(() => {
    window.__dpoDragon = game
    return () => void delete window.__dpoDragon
  }, [game])

  useEffect(() => {
    const later = (fn: () => void, ms: number) => timers.current.push(gameTimeout(fn, ms))
    let finished = false
    const finish = () => {
      if (finished) return
      finished = true
      onFinishRef.current(dragonReport(game))
    }
    const react = (events: DragonEvent[]) => {
      for (const e of events) {
        if (e.type === 'done') {
          later(finish, FINISH_PAUSE_MS)
          continue
        }
        if (e.type !== 'wrong') setSay({ text: SAYINGS[e.type], kind: e.type })
        if (e.type === 'sneak' || e.type === 'gong') {
          sfx.correct()
          setMood((m) => ({ mood: e.type === 'gong' ? 'cheer' : 'happy', pulse: m.pulse + 1 }))
        } else if (e.type === 'stir' || e.type === 'weak') {
          setMood((m) => ({ mood: 'think', pulse: m.pulse + 1 }))
        } else if (e.type === 'awake' || e.type === 'timeout') {
          sfx.wrong()
          setMood((m) => ({ mood: 'sad', pulse: m.pulse + 1 }))
          if (game.failed) sfx.fail()
        } else if (e.type === 'wrong') {
          setWrongKey(e.midi)
          later(() => setWrongKey((k) => (k === e.midi ? null : k)), 450)
        }
      }
      setTick((t) => t + 1)
    }
    game.show(gameNow())
    const stopFinish = onFinishRequest(finish)
    const unsubscribe = subscribe((e) => {
      if (e.type !== 'on' || game.done) return
      const measured = e.source === 'midi'
      if (measured) game.setRange(rangeOf(useSettings.getState().touchRange, e.device))
      react(game.press(e.midi, e.time, measured ? e.velocity : null))
    })
    let raf = 0
    const frame = () => {
      if (!game.done) {
        const now = gameNow()
        const events = game.update(now)
        if (events.length) react(events)
        setPatience(game.patience(now))
      }
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    const pending = timers.current
    return () => {
      cancelAnimationFrame(raf)
      unsubscribe()
      stopFinish()
      pending.forEach((cancel) => cancel())
    }
  }, [game])

  useEffect(() => setComputerKeyboardBase(lesson.keyboard.low), [lesson.keyboard.low])

  const position = game.position
  const start = Math.floor(Math.min(position, game.records.length - 1) / PAGE) * PAGE
  const pageRecords = game.records.slice(start, start + PAGE)
  const steps: TouchStep[] = pageRecords.map((r) => ({
    melody: 0,
    notes: [{ midi: r.midi, clef: naturalClef(r.midi) === 'bass' ? 'bass' : lesson.clef }],
    dyn: r.dyn,
  }))
  const states: StepState[] = pageRecords.map((_, i) =>
    start + i < position ? 'done' : start + i === position ? 'current' : 'todo',
  )
  const current = game.current
  const marks: Partial<Record<number, KeyMark>> = {}
  if (wrongKey !== null) marks[wrongKey] = 'wrong'
  const awake = say?.kind === 'awake'

  return (
    <div className="game dragon" data-wake={game.wake}>
      <header className="game-top">
        <button className="icon-btn" onClick={onExit} aria-label="Dersten çık">
          ✕
        </button>
        <div className="progress" role="progressbar" aria-valuenow={Math.round((position / game.records.length) * 100)}>
          <div className="progress-fill" style={{ width: `${(position / game.records.length) * 100}%` }} />
        </div>
        {game.hearts !== null ? (
          <span className="hearts" aria-label={`${game.heartsLeft} can`}>
            ❤️ {game.heartsLeft}
          </span>
        ) : (
          <span className="counter">
            {Math.min(position + 1, game.records.length)}/{game.records.length}
          </span>
        )}
      </header>

      <div className="dragon-cave">
        <DragonArt wake={game.wake} awake={awake} gongs={game.gongs} taken={position} total={game.records.length} />
        <div className="dragon-notis">
          <Mascot mood={mood.mood} pulse={mood.pulse} size={62} />
        </div>
        <p className="dragon-say" key={`${say?.text}${position}`} data-say={say?.kind}>
          {say?.text ?? 'Ejderha uyuyor. p ise hafif, f ise güçlü!'}
        </p>
        <div className="dragon-patience" aria-hidden>
          <div style={{ width: `${patience * 100}%` }} />
        </div>
      </div>

      <div
        className="staff-wrap melody-wrap"
        data-pending={current ? String(current.midi) : ''}
        data-dyn={current?.dyn}
      >
        <MelodyStaff steps={steps} states={states} hit={[]} clef={lesson.clef} wrong={wrongKey !== null} touch />
      </div>

      <p className={`feedback ${wrongKey !== null ? 'bad' : ''}`} aria-live="polite">
        {wrongKey !== null ? `${solfegeName(wrongKey)} değil` : ' '}
      </p>

      <PianoKeyboard
        low={lesson.keyboard.low}
        high={lesson.keyboard.high}
        marks={marks}
        showLabels={showKeyLabels}
        focus={current ? [current.midi] : []}
      />
    </div>
  )
}

/** The cave: the dragon over its gold, eyes opening with each stir, bats until the gongs send them off. */
function DragonArt({
  wake,
  awake,
  gongs,
  taken,
  total,
}: {
  wake: number
  awake: boolean
  gongs: number
  taken: number
  total: number
}) {
  const open = awake ? 1 : wake / WAKE_MAX
  const bats = Math.max(0, 3 - gongs)
  const gold = Math.max(0, 1 - taken / total)
  const eye = (x: number, opening: number) =>
    opening <= 0 ? (
      <path d={`M${x - 7} 62 q7 5 14 0`} stroke="#2b1a5c" strokeWidth={2.4} fill="none" strokeLinecap="round" />
    ) : (
      <g>
        <ellipse cx={x} cy={62} rx={7} ry={1 + 5 * opening} fill="#fff7c2" stroke="#2b1a5c" strokeWidth={2} />
        <ellipse cx={x} cy={62} rx={1.6} ry={0.6 + 4 * opening} fill="#2b1a5c" />
      </g>
    )
  return (
    <svg
      viewBox="0 0 320 130"
      className="dragon-art"
      role="img"
      aria-label="Uyuyan ejderha"
      data-awake={awake || undefined}
    >
      <path d="M0 130 V40 Q40 0 160 6 Q280 0 320 40 V130 z" fill="#4a3f63" />
      <path d="M14 130 V52 Q50 18 160 22 Q270 18 306 52 V130 z" fill="#5d5279" />
      {/* gold */}
      <g opacity={0.35 + 0.65 * gold}>
        <ellipse cx={200} cy={118} rx={70 * (0.5 + gold / 2)} ry={10} fill="#ffc800" />
        <circle cx={180} cy={112} r={5} fill="#ffd84d" stroke="#e0a800" />
        <circle cx={214} cy={110} r={5} fill="#ffd84d" stroke="#e0a800" />
        <circle cx={232} cy={115} r={4} fill="#ffd84d" stroke="#e0a800" />
      </g>
      {/* body and tail */}
      <path d="M120 116 Q140 70 200 78 Q262 84 270 112 z" fill="#58cc02" stroke="#2b1a5c" strokeWidth={2.5} />
      <path d="M268 108 q30 -6 34 -30 q-14 10 -22 8" fill="#58cc02" stroke="#2b1a5c" strokeWidth={2.5} />
      <path
        d="M160 80 l6 -10 l6 9 M182 77 l6 -11 l6 10 M206 78 l6 -10 l6 10"
        fill="#8be04e"
        stroke="#2b1a5c"
        strokeWidth={2}
      />
      {/* head */}
      <g className="dragon-head">
        <path
          d="M60 96 Q56 52 100 50 Q138 50 142 82 Q140 104 112 106 z"
          fill="#58cc02"
          stroke="#2b1a5c"
          strokeWidth={2.5}
        />
        <path d="M76 52 l-8 -16 l16 10 M110 50 l6 -16 l6 16" fill="#8be04e" stroke="#2b1a5c" strokeWidth={2} />
        {eye(88, open)}
        {eye(116, open)}
        <circle cx={68} cy={90} r={2} fill="#2b1a5c" />
        <path
          d={awake ? 'M66 98 q24 14 46 0' : 'M70 98 q18 4 36 0'}
          stroke="#2b1a5c"
          strokeWidth={2.4}
          fill={awake ? '#d63a3a' : 'none'}
        />
      </g>
      {!awake && wake === 0 && (
        <g className="dragon-zzz" fill="#8fdcff" fontWeight={800}>
          <text x={140} y={46} fontSize={14}>
            z
          </text>
          <text x={152} y={34} fontSize={18}>
            Z
          </text>
        </g>
      )}
      {/* bats */}
      {Array.from({ length: bats }, (_, i) => (
        <path
          key={i}
          className="dragon-bat"
          d={`M${40 + i * 110} ${24 + (i % 2) * 8} q6 -8 10 0 q4 -8 10 0 q-4 6 -10 6 q-6 0 -10 -6 z`}
          fill="#2b1a5c"
        />
      ))}
      {/* the gong */}
      <g transform="translate(290 70)">
        <path d="M-12 -30 V10 M12 -30 V10 M-14 -30 H14" stroke="#c27a3a" strokeWidth={3} />
        <circle r={10} cy={-8} fill="#e0a800" stroke="#2b1a5c" strokeWidth={2} />
      </g>
    </svg>
  )
}
