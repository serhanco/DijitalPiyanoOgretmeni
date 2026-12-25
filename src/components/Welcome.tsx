import { useState } from 'react'
import { useMidi } from '../midi/midiStore'
import { useProfile } from '../state/profile'
import { useSettings, type PlayMode } from '../state/settings'
import { markWelcomed } from './welcomeState'
import { Mascot, type MascotMood } from './Mascot'

type Keyboard = PlayMode

const KEYBOARDS: { id: Keyboard; icon: string; title: string; text: string }[] = [
  { id: 'piano', icon: '🎹', title: 'Dijital piyano', text: 'USB ya da Bluetooth MIDI ile bağlanır' },
  { id: 'small', icon: '🎛️', title: 'Küçük MIDI klavye', text: '25 tuşlu bir kontrol klavyesi' },
  { id: 'screen', icon: '📱', title: 'Ekran klavyesi', text: 'Şimdilik ekrandan ya da bilgisayar tuşlarıyla' },
]

const LEVELS: { id: 'new' | 'some'; icon: string; title: string; text: string }[] = [
  { id: 'new', icon: '🌱', title: 'Sıfırdan başlıyorum', text: 'Klavyeyi ve notaları en baştan öğrenelim' },
  { id: 'some', icon: '⤳', title: 'Biraz biliyorum', text: 'Kısa bir yerleştirme sınavı, bildiklerini atla' },
]

const GOALS = [
  { xp: 10, name: 'Rahat', text: '1 kısa ders' },
  { xp: 20, name: 'Normal', text: '2 ders' },
  { xp: 30, name: 'Kararlı', text: '3 ders' },
  { xp: 50, name: 'Hırslı', text: '5 ders' },
]

interface Props {
  /** `placement`: the learner said "biraz biliyorum", so the placement test starts. */
  onDone: (placement: boolean) => void
}

/** First launch: Notiş says hello, asks about the keyboard and the daily goal, then the map opens. */
export function Welcome({ onDone }: Props) {
  const [step, setStep] = useState(0)
  const [keyboard, setKeyboard] = useState<Keyboard | null>(() => useSettings.getState().playMode)
  const [level, setLevel] = useState<'new' | 'some'>('new')
  const { dailyGoal, setDailyGoal } = useProfile()
  const set = useSettings((s) => s.set)
  const connect = useMidi((s) => s.connect)
  const status = useMidi((s) => s.status)
  const devices = useMidi((s) => s.devices)
  // A keyboard already connected answers the question until the learner picks: a 25-key one is the small kind.
  const seen: Keyboard | null = devices.length
    ? devices.some((d) => d.keyboard && d.keyboard.keys <= 25)
      ? 'small'
      : 'piano'
    : null
  const choice = keyboard ?? seen
  const steps = 4

  const finish = (placement = false) => {
    markWelcomed()
    onDone(placement)
  }

  const pickKeyboard = (k: Keyboard) => {
    setKeyboard(k)
    // A 25-key controller cannot reach every octave: accept the right note in any octave.
    set({ ignoreOctave: k === 'small', playMode: k })
  }
  const next = () => {
    // The keyboard question needs an answer: a connected keyboard counts as one.
    if (step === 1 && !keyboard && choice) pickKeyboard(choice)
    setStep(step + 1)
  }

  let mood: MascotMood = 'happy'
  let say: string
  let body: React.ReactNode
  if (step === 0) {
    say = 'Merhaba, ben Notiş! Sana piyano çalmayı oyunlarla öğreteceğim.'
    body = (
      <p className="welcome-text">
        Notaları okumayı, ritmi, gamları ve akorları küçük derslerle ve mini oyunlarla öğreneceksin. Önce üç kısa soru
        soracağım.
      </p>
    )
  } else if (step === 1) {
    mood = seen && !keyboard ? 'happy' : 'think'
    say = seen && !keyboard ? 'Bir klavye bağlı, gördüm! Onunla mı çalışacaksın?' : 'Hangi klavyeyle çalışacaksın?'
    body = (
      <>
        <div className="welcome-options" role="radiogroup" aria-label="Klavye">
          {KEYBOARDS.map((k) => (
            <button
              key={k.id}
              className={`welcome-option ${choice === k.id ? 'on' : ''}`}
              role="radio"
              aria-checked={choice === k.id}
              data-welcome-keyboard={k.id}
              onClick={() => pickKeyboard(k.id)}
            >
              <span className="welcome-option-icon" aria-hidden>
                {k.icon}
              </span>
              <span>
                <b>{k.title}</b>
                <span className="muted">{k.text}</span>
              </span>
            </button>
          ))}
        </div>
        {choice && choice !== 'screen' && (
          <button
            className="btn btn-small welcome-connect"
            onClick={() => void connect()}
            disabled={status === 'requesting' || status === 'ready'}
          >
            {status === 'ready' ? 'MIDI hazır ✓' : 'Şimdi bağlan'}
          </button>
        )}
      </>
    )
  } else if (step === 2) {
    mood = 'think'
    say = 'Piyanoda nerdesin?'
    body = (
      <div className="welcome-options" role="radiogroup" aria-label="Seviye">
        {LEVELS.map((l) => (
          <button
            key={l.id}
            className={`welcome-option ${level === l.id ? 'on' : ''}`}
            role="radio"
            aria-checked={level === l.id}
            data-welcome-level={l.id}
            onClick={() => setLevel(l.id)}
          >
            <span className="welcome-option-icon" aria-hidden>
              {l.icon}
            </span>
            <span>
              <b>{l.title}</b>
              <span className="muted">{l.text}</span>
            </span>
          </button>
        ))}
      </div>
    )
  } else {
    say = 'Günde ne kadar çalışmak istersin?'
    body = (
      <div className="welcome-options" role="radiogroup" aria-label="Günlük hedef">
        {GOALS.map((g) => (
          <button
            key={g.xp}
            className={`welcome-option ${dailyGoal === g.xp ? 'on' : ''}`}
            role="radio"
            aria-checked={dailyGoal === g.xp}
            data-welcome-goal={g.xp}
            onClick={() => setDailyGoal(g.xp)}
          >
            <span className="welcome-option-icon" aria-hidden>
              🔥
            </span>
            <span>
              <b>
                {g.name}: {g.xp} XP
              </b>
              <span className="muted">{g.text}</span>
            </span>
          </button>
        ))}
      </div>
    )
  }

  const last = step === steps - 1
  return (
    <div className="welcome" role="dialog" aria-modal="true" aria-label="Hoş geldin">
      <div className="welcome-card">
        <div className="welcome-dots" aria-hidden>
          {Array.from({ length: steps }, (_, i) => (
            <span key={i} className={i <= step ? 'on' : ''} />
          ))}
        </div>
        <div className="welcome-say">
          <Mascot mood={mood} size={96} pulse={step} />
          <p className="greeting-say">{say}</p>
        </div>
        {body}
        <div className="welcome-actions">
          <button
            className="btn welcome-next"
            onClick={() => (last ? finish(level === 'some') : next())}
            disabled={step === 1 && !choice}
          >
            {last ? (level === 'some' ? 'Sınava başla' : 'Haritaya geç') : step === 0 ? 'Tanıştık!' : 'Devam'}
          </button>
          {!last && (
            <button className="link welcome-skip" onClick={() => finish()}>
              Şimdilik geç
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
