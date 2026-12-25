// Before a Dokunuş lesson that needs a real piano: a gate when no MIDI
// keyboard is connected ("Şimdilik geç" never locks the next lessons), and a
// short calibration of the keyboard's softest and loudest stroke, kept per
// keyboard in the settings.

import { useEffect, useRef, useState } from 'react'
import { Mascot } from '../../components/Mascot'
import { CALIBRATION_STROKES, rangeFrom, type TouchRange } from '../../games/touch/dynamics'
import { deviceKey } from './touchSetup'
import type { NoteLesson } from '../../games/noteHunter/lessons'
import { subscribe } from '../../input/inputBus'
import { useSettings } from '../../state/settings'

export function PianoGate({ lesson, onTry, onExit }: { lesson: NoteLesson; onTry: () => void; onExit: () => void }) {
  const what = lesson.piano === 'pedal' ? 'piyanonun sağ pedalını' : 'tuşlara ne kadar güçlü bastığını'
  return (
    <div className="game touch-gate" data-piano-gate={lesson.piano}>
      <header className="game-top">
        <button className="icon-btn" onClick={onExit} aria-label="Dersten çık">
          ✕
        </button>
      </header>
      <div className="touch-gate-card">
        <Mascot mood="think" size={110} />
        <h2>🎹 Bu ders piyanoyla çalışılır</h2>
        <p>
          Bu derste {what} ölçüyorum. Ekran ve bilgisayar klavyesi bunu bana söyleyemiyor. Piyanonu bağlayınca ders
          kendiliğinden açılır.
        </p>
        <p className="small muted">Şimdilik geçebilirsin: sonraki dersler bu yüzden kilitlenmez.</p>
        <div className="touch-gate-actions">
          <button className="btn" onClick={onExit} data-gate-skip>
            Şimdilik geç
          </button>
          <button className="btn btn-secondary" onClick={onTry} data-gate-try>
            Yine de ekranla dene
          </button>
        </div>
      </div>
    </div>
  )
}

type Phase = 'soft' | 'loud' | 'retry'

/** Three softest and three loudest strokes; the medians make the range. */
export function TouchCalibration({ onDone, onExit }: { onDone: (range: TouchRange) => void; onExit: () => void }) {
  const [phase, setPhase] = useState<Phase>('soft')
  const [count, setCount] = useState(0)
  const strokes = useRef({ soft: [] as number[], loud: [] as number[] })
  const onDoneRef = useRef(onDone)
  useEffect(() => {
    onDoneRef.current = onDone
  })

  useEffect(
    () =>
      subscribe((e) => {
        if (e.type !== 'on' || e.source !== 'midi') return
        const list = strokes.current
        if (phase !== 'loud') {
          list.soft.push(e.velocity)
          setCount(list.soft.length)
          if (list.soft.length >= CALIBRATION_STROKES) {
            setPhase('loud')
            setCount(0)
          }
          return
        }
        list.loud.push(e.velocity)
        setCount(list.loud.length)
        if (list.loud.length < CALIBRATION_STROKES) return
        const range = rangeFrom(list.soft, list.loud)
        strokes.current = { soft: [], loud: [] }
        setCount(0)
        if (!range) {
          setPhase('retry')
          return
        }
        const settings = useSettings.getState()
        settings.set({ touchRange: { ...settings.touchRange, [deviceKey(e.device)]: range } })
        onDoneRef.current(range)
      }),
    [phase],
  )

  return (
    <div className="game touch-calibration" data-calibration={phase}>
      <header className="game-top">
        <button className="icon-btn" onClick={onExit} aria-label="Dersten çık">
          ✕
        </button>
        <span className="counter">Dokunuş ayarı</span>
      </header>
      <div className="touch-gate-card">
        <Mascot mood={phase === 'loud' ? 'cheer' : 'think'} size={100} />
        <h2>{phase === 'loud' ? 'Şimdi en güçlü basışın' : 'Önce en hafif basışın'}</h2>
        <p>
          {phase === 'loud'
            ? `Herhangi bir tuşa ${CALIBRATION_STROKES} kez güçlü bas, gong çalar gibi.`
            : phase === 'retry'
              ? 'Hafifle güçlü arasında fark çok azdı. Bir daha deneyelim: önce çok hafif, parmak ucuyla.'
              : `Herhangi bir tuşa ${CALIBRATION_STROKES} kez çok hafif bas, ses zar zor çıksın.`}
        </p>
        <div className="calibration-dots" aria-label={`${count}/${CALIBRATION_STROKES}`}>
          {Array.from({ length: CALIBRATION_STROKES }, (_, i) => (
            <span key={i} className={`calibration-dot ${i < count ? 'on' : ''} ${phase === 'loud' ? 'loud' : ''}`} />
          ))}
        </div>
        <p className="small muted">Her piyano aynı vuruşa farklı güç verir; puanları senin aralığına göre veririm.</p>
      </div>
    </div>
  )
}
