// Akor Postası: envelopes ride a belt, each stamp a chord written on the
// staff (a bar of a real piece on the golden ones); the learner reads it and
// taps the mailbox with its name, or plays its root on the piano. An envelope
// that reaches the belt's end is a lost letter and costs a heart. Hızlı
// Okuma is the same counter against a minute. Engine: games/reading/post.ts.

import { useEffect, useMemo, useRef, useState } from 'react'
import { playParts } from '../audio/earSound'
import { initPiano } from '../audio/piano'
import { sfx } from '../audio/sfx'
import { Mascot, type MascotMood } from '../components/Mascot'
import { TheoryArt } from '../components/TheoryArt'
import type { NoteLesson } from '../games/noteHunter/lessons'
import type { SessionSummary } from '../games/noteHunter/summary'
import {
  type Envelope,
  POST_HEARTS,
  PostGame,
  type PostEvent,
  type PostMode,
  type Shift,
  SPRINT_MS,
  summarizePost,
} from '../games/reading/post'
import { postDeck } from '../games/reading/postDecks'
import { TRAP_TEXT } from '../games/reading/report'
import { tipForReport } from '../games/reading/tips'
import { gameNow, gameTimeout } from '../input/gameClock'
import { subscribe } from '../input/inputBus'
import { useMidi } from '../midi/midiStore'
import { useSettings } from '../state/settings'
import { onFinishRequest } from '../testing/finishRequest'

interface Props {
  lesson: NoteLesson
  onFinish: (summary: SessionSummary) => void
  onExit: () => void
}

declare global {
  interface Window {
    __dpoPost?: PostGame
  }
}

const FINISH_PAUSE_MS = 900
/** Right answers in a row that ring the combo bell. */
const COMBO_EVERY = 5

type Fate = 'belt' | 'delivered' | 'lost' | 'missed'

/** Three bars or more on the stamp (a progression, a piece's phrase): a wide envelope. */
const isWide = (e: Envelope) => e.stamp.kind === 'score' && e.stamp.bars[1] - e.stamp.bars[0] >= 2

interface Say {
  text: string
  tone: 'good' | 'bad' | 'gold' | 'info'
}

export function PostScreen({ lesson, onFinish, onExit }: Props) {
  const relaxedMode = useSettings((s) => s.relaxedMode)
  const hasPiano = useMidi((s) => s.devices.length > 0)
  const mode: PostMode = lesson.post?.mode ?? 'round'
  const game = useMemo(
    () =>
      new PostGame(postDeck(lesson.post?.level ?? 1), {
        mode,
        hearts: relaxedMode && mode === 'round' ? Infinity : POST_HEARTS,
      }),
    [lesson, mode, relaxedMode],
  )
  const [shift, setShift] = useState<Shift | null>(null)
  const [envelope, setEnvelope] = useState<Envelope | null>(null)
  const [fate, setFate] = useState<Fate>('belt')
  const [wrong, setWrong] = useState<number[]>([])
  const [shown, setShown] = useState<number | null>(null)
  const [say, setSay] = useState<Say | null>(null)
  const [mood, setMood] = useState<{ mood: MascotMood; pulse: number }>({ mood: 'idle', pulse: 0 })
  const [seconds, setSeconds] = useState(Math.round(SPRINT_MS / 1000))
  const [, setTick] = useState(0)
  const beltRef = useRef<HTMLDivElement>(null)
  const envRef = useRef<HTMLDivElement>(null)
  const boxRefs = useRef<(HTMLButtonElement | null)[]>([])
  const timers = useRef<(() => void)[]>([])
  const stopSound = useRef<(() => void) | null>(null)
  const onFinishRef = useRef(onFinish)
  useEffect(() => {
    onFinishRef.current = onFinish
  })

  useEffect(() => {
    window.__dpoPost = game
    return () => void delete window.__dpoPost
  }, [game])

  const later = (fn: () => void, ms: number) => timers.current.push(gameTimeout(fn, ms))

  const finishedRef = useRef(false)
  const finish = () => {
    if (finishedRef.current) return
    finishedRef.current = true
    const summary = summarizePost(game)
    // A practical tip of the level, as after the Atölye's lessons.
    const tip = summary.reading && tipForReport(game.deck.level, summary.reading.traps.length > 0)
    onFinishRef.current(tip && summary.reading ? { ...summary, reading: { ...summary.reading, tip } } : summary)
  }

  const react = (events: PostEvent[]) => {
    for (const e of events) {
      if (e.type === 'shift') {
        setShift(e.shift)
        if (game.envelopes.length) setSay({ text: 'Yeni vardiya: kutular değişti!', tone: 'info' })
      } else if (e.type === 'arrive') {
        setEnvelope(e.envelope)
        setFate('belt')
        setWrong([])
        setShown(null)
        if (e.envelope.golden) {
          setSay({ text: '🌟 Altın zarf: gerçek bir eserden, 3 puan!', tone: 'gold' })
          setMood((m) => ({ mood: 'cheer', pulse: m.pulse + 1 }))
        }
      } else if (e.type === 'lost') {
        setFate('lost')
        setShown(e.envelope.box)
        sfx.wrong()
        setMood((m) => ({ mood: 'sad', pulse: m.pulse + 1 }))
        setSay({
          text: `Kayıp mektup! Doğrusu “${e.envelope.labels[e.envelope.box]}”. ${e.envelope.explain}`,
          tone: 'bad',
        })
        if (game.hearts <= 0) sfx.fail()
      } else if (e.type === 'over') {
        later(() => finishRef.current(), FINISH_PAUSE_MS)
      }
    }
    setTick((t) => t + 1)
  }

  const choose = (box: number) => {
    const e = game.current
    if (!e) return
    void initPiano().catch(() => undefined)
    const firstTry = !game.records[game.records.length - 1]?.wrong.length
    const result = game.choose(box, gameNow())
    if (result === 'ignored') return
    if (result === 'right') {
      // The envelope flies into its box.
      const env = envRef.current?.getBoundingClientRect()
      const target = boxRefs.current[box]?.getBoundingClientRect()
      if (env && target && envRef.current) {
        envRef.current.style.setProperty('--fly-x', `${target.left + target.width / 2 - (env.left + env.width / 2)}px`)
        envRef.current.style.setProperty('--fly-y', `${target.top - (env.top + env.height / 2)}px`)
      }
      setFate('delivered')
      setShown(box)
      if (game.streak > 0 && game.streak % COMBO_EVERY === 0) sfx.combo()
      else sfx.correct()
      if (e.sound && mode !== 'sprint') {
        stopSound.current?.()
        stopSound.current = playParts(e.sound).cancel
      }
      setMood((m) => ({ mood: e.golden && firstTry ? 'cheer' : 'happy', pulse: m.pulse + 1 }))
      setSay(
        e.golden && firstTry
          ? { text: `🌟 Altın zarf teslim! +3`, tone: 'gold' }
          : game.streak >= COMBO_EVERY
            ? { text: `🔥 ${game.streak} zarf üst üste!`, tone: 'good' }
            : { text: firstTry ? 'Teslim edildi!' : 'Sonunda doğru kutuda.', tone: 'good' },
      )
    } else {
      sfx.wrong()
      setWrong((w) => [...w, box])
      setMood((m) => ({ mood: 'sad', pulse: m.pulse + 1 }))
      const trap = e.traps[box]
      if (mode === 'sprint') {
        setFate('missed')
        setShown(e.box)
        setSay({ text: `Doğrusu “${e.labels[e.box]}”.${trap ? ` ${TRAP_TEXT[trap].label}.` : ''}`, tone: 'bad' })
      } else
        setSay({ text: trap ? `O kutu değil: ${TRAP_TEXT[trap].label.toLowerCase()}.` : 'O kutu değil.', tone: 'bad' })
    }
    setTick((t) => t + 1)
  }
  // The loop and the keyboard call the latest handlers.
  const finishRef = useRef(finish)
  const reactRef = useRef(react)
  const chooseRef = useRef(choose)
  useEffect(() => {
    finishRef.current = finish
    reactRef.current = react
    chooseRef.current = choose
  })

  useEffect(() => {
    let raf = 0
    reactRef.current(game.start(gameNow()))
    const stopFinish = onFinishRequest(() => finishRef.current())
    const unsubscribe = subscribe((e) => {
      if (e.type !== 'on' || game.over) return
      const box = game.keyBox(e.midi)
      if (box !== null) chooseRef.current(box)
    })
    const frame = () => {
      if (!game.over) {
        const now = gameNow()
        const events = game.tick(now)
        if (events.length) reactRef.current(events)
        const belt = beltRef.current
        const env = envRef.current
        if (belt && env && game.current) {
          const p = game.progress(now)
          const travel = Math.max(0, belt.clientWidth - env.offsetWidth - 8)
          env.style.left = `${p * travel}px`
          belt.style.setProperty('--left', String(1 - p))
        }
        if (game.mode === 'sprint') {
          const left = Math.ceil(game.timeLeft(now) / 1000)
          setSeconds((s) => (s === left ? s : left))
        }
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
      stopSound.current?.()
    }
  }, [game])

  const boxes = shift?.boxes ?? []
  const sprint = mode === 'sprint'
  const handled = game.delivered + game.lost
  const progress = sprint ? seconds / (SPRINT_MS / 1000) : mode === 'round' ? handled / game.length : 0
  const finite = Number.isFinite(game.hearts)

  return (
    <div className={`game post ${sprint ? 'sprint' : ''}`} data-mode={mode} data-level={game.deck.level}>
      <header className="game-top">
        <button className="icon-btn" onClick={onExit} aria-label="Dersten çık">
          ✕
        </button>
        {mode !== 'endless' ? (
          <div className="progress" role="progressbar" aria-valuenow={Math.round(progress * 100)}>
            <div
              className={`progress-fill ${sprint && seconds <= 10 ? 'hurry' : ''}`}
              style={{ width: `${progress * 100}%` }}
            />
          </div>
        ) : (
          <span className="counter post-score">📮 {game.score} puan</span>
        )}
        {sprint ? (
          <span className="counter post-timer" data-seconds={seconds} aria-label={`${seconds} saniye`}>
            ⏱️ {seconds}
          </span>
        ) : finite ? (
          <span className="hearts" aria-label={`${game.hearts} can`}>
            ❤️ {Math.max(0, game.hearts)}
          </span>
        ) : (
          <span className="counter">
            {Math.min(handled + 1, game.length)}/{game.length}
          </span>
        )}
      </header>

      <div className="post-office">
        <div className="post-notis">
          <Mascot outfit="postman" mood={mood.mood} pulse={mood.pulse} size={58} />
        </div>
        <div className="post-sign">
          <b>{sprint ? '⚡ Hızlı Okuma' : '📮 Akor Postası'}</b>
          {shift?.sign && <span className="post-key">{shift.sign}</span>}
          <span className="post-stats small">
            {sprint ? `✅ ${game.delivered} akor` : `${game.score} puan`}
            {game.streak >= 2 && <span className="post-streak"> · 🔥 {game.streak}</span>}
          </span>
        </div>
        <div className="post-bin" aria-label={`${game.lost} kayıp mektup`} data-lost={game.lost}>
          <span aria-hidden>🗑️</span>
          {!sprint && <span className="small">{game.lost}</span>}
        </div>
      </div>

      <div className="post-belt" ref={beltRef} data-fate={fate}>
        {envelope && (
          <div
            key={envelope.index}
            ref={envRef}
            className={`post-envelope ${envelope.golden ? 'golden' : ''} ${isWide(envelope) ? 'wide' : ''} ${fate}`}
            data-envelope={envelope.index}
            data-box={envelope.box}
            data-golden={envelope.golden ? '' : undefined}
          >
            {envelope.golden && <span className="post-ribbon">🌟 {envelope.golden}</span>}
            <div className="post-stamp">
              <TheoryArt art={envelope.stamp} />
            </div>
            {!sprint && (
              <div className="post-fuse" aria-hidden>
                <div />
              </div>
            )}
          </div>
        )}
      </div>

      <p className={`feedback post-say ${say?.tone ?? ''}`} aria-live="polite" data-say={say?.tone}>
        {say?.text ?? (sprint ? 'Bir dakikan var: oku ve kutusunu seç!' : 'Puldaki akoru oku, doğru kutuya at!')}
      </p>

      <div
        className="post-boxes"
        style={{ gridTemplateColumns: `repeat(${Math.min(boxes.length, 4)}, minmax(0, 1fr))` }}
      >
        {boxes.map((b, i) => (
          <button
            key={`${b.label}-${i}`}
            ref={(el) => {
              boxRefs.current[i] = el
            }}
            className={`post-box ${wrong.includes(i) ? 'wrong' : ''} ${shown === i ? (fate === 'delivered' ? 'right' : 'show') : ''}`}
            data-box={i}
            disabled={!game.current || wrong.includes(i)}
            onClick={() => choose(i)}
          >
            <span className="post-slot" aria-hidden />
            <span className="post-label">{b.label}</span>
          </button>
        ))}
      </div>
      {hasPiano && boxes.some((b) => b.root !== null) && (
        <p className="small muted post-hint">🎹 Akorun kökünü piyanoda çalarak da kutusunu seçebilirsin.</p>
      )}
    </div>
  )
}
