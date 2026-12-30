import { useFinishRequest } from '../testing/finishRequest'
import { useEffect, useMemo, useRef, useState } from 'react'
import { playParts, type SoundPart } from '../audio/earSound'
import { initPiano } from '../audio/piano'
import { sfx } from '../audio/sfx'
import { canSpeak, speak, stopSpeaking } from '../audio/speech'
import { Mascot, type MascotMood } from '../components/Mascot'
import { type KeyMark, PianoKeyboard } from '../components/PianoKeyboard'
import { TheoryArt } from '../components/TheoryArt'
import type { NoteLesson } from '../games/noteHunter/lessons'
import type { SessionSummary } from '../games/noteHunter/summary'
import { buildReading } from '../games/reading/build'
import { summarizeReading } from '../games/reading/report'
import { levelOfLesson, tipForReport } from '../games/reading/tips'
import { QuizSession, summarizeQuiz } from '../games/theory/quiz'
import { readingSpeed } from '../progress/history'
import { subscribe } from '../input/inputBus'
import { pitchClass, solfegeName } from '../music/notes'
import { useSettings } from '../state/settings'

// The treble clef in the staff pictures is a Bravura glyph; VexFlow registers the font.
void import('vexflow/bravura').then(() => document.fonts?.load('30px Bravura')).catch(() => undefined)

/** The clock the reading time is measured with (input events use the same one). */
const clock = () => performance.now()

const NEXT_PAUSE_MS = 700
/** Akor okuma: the chord sounds once read; the next question waits for it (within these bounds). */
const READ_PAUSE_MS: [number, number] = [1100, 2400]
/** Light the right key after this many wrong presses on a key question. */
const HINT_AFTER = 2

interface Props {
  lesson: NoteLesson
  onFinish: (summary: SessionSummary) => void
  onExit: () => void
}

/** Exposed for the smoke test. */
export interface TheoryState {
  phase: 'cards' | 'quiz'
  card: number
  question: number
  /** Key questions: the pitch class to press; choice questions: the right option's index. */
  answer: number | null
  type: 'choice' | 'key' | null
  /** The question on screen was answered (the next one follows after a pause). */
  solved: boolean
  /** How many questions the quiz has. */
  questions: number
}

function shuffle<T>(items: T[]): T[] {
  const out = [...items]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

export function TheoryScreen({ lesson, onFinish, onExit }: Props) {
  // Akor okuma lessons write a new quiz each time they are played.
  const reading = !!lesson.reading
  const spec = useMemo(() => (lesson.reading ? buildReading(lesson.reading) : lesson.theory!), [lesson])
  const { showKeyLabels, narration } = useSettings()
  const quiz = useMemo(() => new QuizSession(spec), [spec])
  // Options in a fresh order each time, so the right answer is not always in the same place.
  const orders = useMemo(
    () => spec.questions.map((q) => (q.type === 'choice' ? shuffle(q.options.map((_, i) => i)) : [])),
    [spec],
  )
  const [card, setCard] = useState(0)
  const [phase, setPhase] = useState<'cards' | 'quiz'>(spec.cards.length ? 'cards' : 'quiz')
  const [question, setQuestion] = useState(0)
  const [wrong, setWrong] = useState<number[]>([])
  const [solved, setSolved] = useState(false)
  const [mood, setMood] = useState<{ mood: MascotMood; pulse: number }>({ mood: 'idle', pulse: 0 })
  const timers = useRef<number[]>([])
  const stopSound = useRef<(() => void) | null>(null)
  const onFinishRef = useRef(onFinish)
  useEffect(() => {
    onFinishRef.current = onFinish
  })

  // The reading time of the last reading lessons, for the report's comparison.
  const previous = useRef<number | null>(null)
  useEffect(() => {
    if (!reading) return
    readingSpeed()
      .then((ms) => {
        previous.current = ms
      })
      .catch(() => undefined)
  }, [reading])
  const report = () => {
    if (!reading) return summarizeQuiz(spec, quiz.records)
    const summary = summarizeReading(spec, quiz.records, previous.current)
    // A practical tip of the lesson's level: a playing one when the reading slips already came with theirs.
    const level = levelOfLesson(lesson.id)
    const tip = level !== null && summary.reading ? tipForReport(level, summary.reading.traps.length > 0) : null
    return tip && summary.reading ? { ...summary, reading: { ...summary.reading, tip } } : summary
  }

  const q = spec.questions[question]
  const steps = spec.cards.length + spec.questions.length

  // A question is on screen from here: its first answer is timed (the reading time).
  useEffect(() => {
    if (phase === 'quiz') quiz.open(clock())
  }, [phase, question, quiz])
  const done = phase === 'cards' ? card : spec.cards.length + question + (solved ? 1 : 0)

  useEffect(() => {
    const state: TheoryState = {
      phase,
      card,
      question,
      answer: phase === 'quiz' ? (q.type === 'choice' ? q.answer : q.pitchClass) : null,
      type: phase === 'quiz' ? q.type : null,
      solved,
      questions: spec.questions.length,
    }
    ;(window as unknown as { __dpoTheory?: TheoryState }).__dpoTheory = state
  }, [phase, card, question, q, solved, spec])

  useEffect(() => {
    if (mood.mood === 'idle') return
    const t = window.setTimeout(() => setMood((m) => ({ ...m, mood: 'idle' })), 900)
    return () => clearTimeout(t)
  }, [mood.mood, mood.pulse])

  useEffect(
    () => () => {
      timers.current.forEach(clearTimeout)
      stopSpeaking()
      stopSound.current?.()
    },
    [],
  )

  /** The "Dinle" button of a card or question with a sound (ear lessons). Returns how long it plays. */
  const listen = (parts: SoundPart[]) => {
    void initPiano().catch(() => undefined)
    stopSound.current?.()
    const played = playParts(parts)
    stopSound.current = played.cancel
    return played.ms
  }
  // A question with a sound plays it as it opens (the tap that opened it unlocked the audio).
  const questionSound = phase === 'quiz' ? spec.questions[question].sound : undefined
  useEffect(() => {
    if (!questionSound) return
    const t = window.setTimeout(() => {
      stopSound.current?.()
      stopSound.current = playParts(questionSound).cancel
    }, 300)
    return () => clearTimeout(t)
  }, [questionSound])

  // What the 🔊 button (and the narration setting) reads: the card, or the question.
  const spoken =
    phase === 'cards' ? `${spec.cards[card].title}. ${spec.cards[card].text}` : spec.questions[question].prompt
  useEffect(() => {
    if (narration) speak(spoken)
  }, [narration, spoken])
  useFinishRequest(() => onFinishRef.current(report()))

  const answered = (result: ReturnType<QuizSession['choose']>, value: number) => {
    if (result === 'correct') {
      setSolved(true)
      sfx.correct()
      setMood((m) => ({ mood: 'happy', pulse: m.pulse + 1 }))
      // Akor okuma: the chord just read sounds (a broken one as written, then gathered).
      const ms = q.solvedSound ? listen(q.solvedSound) : 0
      const pause = reading ? Math.min(READ_PAUSE_MS[1], Math.max(READ_PAUSE_MS[0], ms + 200)) : NEXT_PAUSE_MS
      timers.current.push(
        window.setTimeout(() => {
          if (quiz.done) {
            onFinishRef.current(report())
            return
          }
          setQuestion(quiz.position)
          setWrong([])
          setSolved(false)
        }, pause),
      )
    } else if (result === 'wrong') {
      setWrong((w) => [...w, value])
      sfx.wrong()
      setMood((m) => ({ mood: 'sad', pulse: m.pulse + 1 }))
      // The chord the wrong option names, to hear how it differs.
      const heard = q.type === 'choice' ? q.optionSounds?.[value] : null
      if (heard) listen(heard)
    }
  }
  const answeredRef = useRef(answered)
  useEffect(() => {
    answeredRef.current = answered
  })

  // Key questions take presses from every input (MIDI, screen, computer keyboard).
  useEffect(
    () =>
      subscribe((e) => {
        if (e.type !== 'on' || phase !== 'quiz' || solved) return
        answeredRef.current(quiz.press(e.midi, clock()), e.midi)
      }),
    [quiz, phase, solved],
  )

  const choose = (option: number) => {
    if (solved || wrong.includes(option)) return
    answered(quiz.choose(option, clock()), option)
  }

  const marks: Partial<Record<number, KeyMark>> = {}
  if (phase === 'quiz' && q.type === 'key') {
    const last = wrong[wrong.length - 1]
    if (last !== undefined && !solved) marks[last] = 'wrong'
    if (wrong.length >= HINT_AFTER || solved)
      for (let m = lesson.keyboard.low; m <= lesson.keyboard.high; m++)
        if (pitchClass(m) === q.pitchClass) marks[m] = solved ? 'correct' : 'hint'
  }

  const c = spec.cards[card]
  return (
    <div className="game theory">
      <header className="game-top">
        <button className="icon-btn" onClick={onExit} aria-label="Dersten çık">
          ✕
        </button>
        <div className="progress" role="progressbar" aria-valuenow={Math.round((done / steps) * 100)}>
          <div className="progress-fill" style={{ width: `${(done / steps) * 100}%` }} />
        </div>
        <span className="counter">
          {phase === 'cards' ? `📖 ${card + 1}/${spec.cards.length}` : `❓ ${question + 1}/${spec.questions.length}`}
        </span>
      </header>

      {phase === 'cards' ? (
        <section className="theory-card" key={`c${card}`} data-card={card}>
          <div className="prompt-row">
            <Mascot mood={card === 0 ? 'happy' : 'think'} size={64} outfit={reading ? 'reader' : undefined} />
            <h2>{c.title}</h2>
            {canSpeak() && (
              <button className="icon-btn speak-btn" onClick={() => speak(spoken)} aria-label="Sesli oku">
                🔊
              </button>
            )}
          </div>
          {c.art && <TheoryArt art={c.art} gather="loop" />}
          {c.sound && (
            <button className="btn btn-secondary listen-btn" onClick={() => listen(c.sound!)}>
              🔊 Dinle
            </button>
          )}
          <p className="theory-text">{c.text}</p>
          <div className="actions">
            {card > 0 && (
              <button className="btn btn-secondary" onClick={() => setCard(card - 1)}>
                Geri
              </button>
            )}
            <button
              className="btn theory-next"
              onClick={() => (card + 1 < spec.cards.length ? setCard(card + 1) : setPhase('quiz'))}
            >
              {card + 1 < spec.cards.length ? 'Devam' : 'Teste başla'}
            </button>
          </div>
        </section>
      ) : (
        <section className="theory-quiz" key={`q${question}`} data-question={question} data-type={q.type}>
          <div className="prompt-row">
            <Mascot mood={mood.mood} pulse={mood.pulse} size={64} outfit={reading ? 'reader' : undefined} />
            <p className="prompt">{q.prompt}</p>
            {canSpeak() && (
              <button className="icon-btn speak-btn" onClick={() => speak(spoken)} aria-label="Sesli oku">
                🔊
              </button>
            )}
          </div>
          {q.art && <TheoryArt art={q.art} gather={solved} />}
          {q.sound && (
            <button className="btn btn-secondary listen-btn" onClick={() => listen(q.sound!)}>
              🔊 Tekrar dinle
            </button>
          )}
          {q.type === 'choice' && (
            <div className={`quiz-options ${q.optionArt ? 'pictures' : ''}`}>
              {orders[question].map((i, k) => (
                <button
                  key={i}
                  data-option={i}
                  className={`quiz-option ${solved && i === q.answer ? 'right' : wrong.includes(i) ? 'wrong' : ''}`}
                  disabled={wrong.includes(i)}
                  onClick={() => choose(i)}
                  // A picture's name would give the answer away: the options are read by their place.
                  aria-label={q.optionArt ? `${k + 1}. seçenek` : undefined}
                >
                  {q.optionArt ? <TheoryArt art={q.optionArt[i]} /> : q.options[i]}
                </button>
              ))}
            </div>
          )}
          <p className={`feedback ${solved ? 'good' : wrong.length ? 'bad' : ''}`} aria-live="polite">
            {solved
              ? 'Doğru!'
              : wrong.length
                ? `💡 ${q.explain}${q.type === 'key' ? ` Bastığın tuş: ${solfegeName(wrong[wrong.length - 1], false)}.` : ''}`
                : ' '}
          </p>
          {q.type === 'key' && (
            <PianoKeyboard
              low={lesson.keyboard.low}
              high={lesson.keyboard.high}
              marks={marks}
              showLabels={showKeyLabels && wrong.length >= HINT_AFTER}
            />
          )}
        </section>
      )}
    </div>
  )
}
