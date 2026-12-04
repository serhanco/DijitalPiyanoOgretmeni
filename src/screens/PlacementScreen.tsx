// Yerleştirme sınavı: Notiş asks short probes made of the units' own lessons
// (`progress/placement.ts` picks each next one), each played on the screen of
// its lesson. Between probes the learner can say "bunu bilmiyorum" to skip
// the rest of a section. The probes' reports are joined by `placementReport`,
// and the cards they played travel with it in `cards`.

import { useEffect, useMemo, useRef, useState } from 'react'
import { sfx } from '../audio/sfx'
import { Mascot, type MascotMood } from '../components/Mascot'
import type { SessionSummary } from '../games/noteHunter/summary'
import { setComputerKeyboardBase } from '../input/computerKeyboard'
import {
  nextProbe,
  PLACE_PASS,
  placementReport,
  plannedSections,
  type Probe,
  type Results,
  type SectionId,
  SECTIONS,
} from '../progress/placement'
import { cardResults, type CardResult } from '../progress/srs'
import { finishPending, useFinishRequest } from '../testing/finishRequest'
import { LessonPlayer, type LessonScreenProps } from './LessonPlayer'

type Stage = 'intro' | 'play' | 'between'

declare global {
  interface Window {
    __dpoPlacement?: { stage: Stage; probe: string | null; asked: string[] }
  }
}

interface Played {
  probe: Probe
  summary: SessionSummary
}

export function PlacementScreen({ onFinish, onExit }: LessonScreenProps) {
  const [stage, setStage] = useState<Stage>('intro')
  const [results, setResults] = useState<Results>({})
  const [played, setPlayed] = useState<Played[]>([])
  const [leftOut, setLeftOut] = useState<SectionId[]>([])
  const [mood, setMood] = useState<{ mood: MascotMood; pulse: number }>({ mood: 'happy', pulse: 0 })
  const probe = useMemo(() => nextProbe(results, leftOut), [results, leftOut])
  const last = played.at(-1)

  const ref = useRef({ stage, results, played, leftOut })
  const cardsRef = useRef<CardResult[]>([])
  useEffect(() => {
    ref.current = { stage, results, played, leftOut }
  })
  const report = (p: Played[], r: Results, out: SectionId[]): SessionSummary => ({
    ...placementReport(p, r, out),
    cards: cardsRef.current,
  })
  // "Dersi bitir" between the probes ends the test with what was played.
  useFinishRequest(() => {
    const { stage: st, played: p, results: r, leftOut: out } = ref.current
    if (st !== 'play') onFinish(report(p, r, out))
  })

  useEffect(() => {
    window.__dpoPlacement = {
      stage,
      probe: probe?.lesson.id ?? null,
      asked: played.map((p) => p.probe.lesson.id),
    }
  })
  useEffect(() => () => void delete window.__dpoPlacement, [])

  const play = () => {
    if (!probe) return
    setComputerKeyboardBase(probe.lesson.keyboard.low)
    setStage('play')
  }

  const onProbe = (s: SessionSummary) => {
    const p = probe!
    const r = { ...ref.current.results, [p.lesson.id]: { accuracy: s.accuracy, failed: s.failed } }
    const list = [...ref.current.played, { probe: p, summary: s }]
    cardsRef.current = [...cardsRef.current, ...cardResults(p.lesson, s)]
    ref.current = { ...ref.current, results: r, played: list }
    // A test finish inside a probe ends the whole test.
    if (finishPending()) {
      onFinish(report(list, r, ref.current.leftOut))
      return
    }
    const good = !s.failed && s.accuracy >= PLACE_PASS
    setMood((m) => ({ mood: good ? 'cheer' : 'think', pulse: m.pulse + 1 }))
    if (good) sfx.correct()
    setResults(r)
    setPlayed(list)
    setStage('between')
  }

  /** "Bunu bilmiyorum": the next probe counts as skipped, which ends its section. */
  const skip = () => {
    if (!probe) return
    setResults((r) => ({ ...r, [probe.lesson.id]: 'skip' }))
    setMood((m) => ({ mood: 'happy', pulse: m.pulse + 1 }))
  }

  const finish = () => onFinish(report(played, results, leftOut))

  if (stage === 'play' && probe)
    return <LessonPlayer key={probe.lesson.id} lesson={probe.lesson} onFinish={onProbe} onExit={onExit} />

  const sections = plannedSections(leftOut)
  const sectionOf = (id: SectionId) => SECTIONS.find((s) => s.id === id)!
  const done = (id: SectionId) =>
    !!probe && SECTIONS.findIndex((s) => s.id === id) < SECTIONS.indexOf(sectionOf(probe.section))
  const line =
    stage === 'intro'
      ? 'Biraz biliyor musun? Göster bakalım! Kısa sorular soracağım; bildiklerini atlayıp haritada oradan başlarsın.'
      : !probe
        ? 'Sınav bitti! Sonuçlara bakalım.'
        : last && !last.summary.failed && last.summary.accuracy >= PLACE_PASS
          ? 'Harika! Bir sonrakine geçelim.'
          : 'Tamam, orayı birlikte çalışırız. Başka bir konuya geçelim.'

  return (
    <div className="game boss mix placement" data-stage={stage}>
      <header className="game-top">
        <button className="icon-btn" onClick={onExit} aria-label="Dersten çık">
          ✕
        </button>
        <div className="boss-steps" aria-label="Bölümler">
          {sections.map((s, i) => (
            <span
              key={s.id}
              className={`boss-step ${probe?.section === s.id ? 'now' : done(s.id) || (!probe && played.length) ? 'done' : ''}`}
              title={s.title}
            >
              {i + 1}
            </span>
          ))}
        </div>
        <span className="counter">⤳ {played.length}</span>
      </header>

      <section className="boss-arena">
        <h2 className="boss-name">Yerleştirme Sınavı</h2>
        <div className="boss-stage">
          <p className="boss-say" key={line}>
            {line}
          </p>
          <Mascot mood={mood.mood} pulse={mood.pulse} size={120} />
        </div>

        {stage === 'intro' ? (
          <>
            <ol className="boss-plan">
              {SECTIONS.map((s) => (
                <li key={s.id} data-left-out={leftOut.includes(s.id) || undefined}>
                  <b>{s.title}</b> <span className="muted">{s.probes.map((p) => p.label).join(', ')}</span>
                  {s.optional && (
                    <label className="placement-optional">
                      <input
                        type="checkbox"
                        checked={!leftOut.includes(s.id)}
                        onChange={(e) =>
                          setLeftOut((out) => (e.target.checked ? out.filter((x) => x !== s.id) : [...out, s.id]))
                        }
                      />{' '}
                      sor
                    </label>
                  )}
                </li>
              ))}
            </ol>
            <p className="small muted">
              Her konuda kolaydan zora gider; zorlandığın yerde o konuyu bırakır. Sınav ders açar, yıldız vermez:
              yıldızlarını oynayarak toplarsın. Yaklaşık 10–15 dakika.
            </p>
            <button className="btn boss-go" onClick={play} data-placement-go>
              ▶ Başla
            </button>
          </>
        ) : (
          <>
            {last && (
              <p className="boss-result">
                {sectionOf(last.probe.section).title}, {last.probe.label}:{' '}
                <b>%{Math.round(last.summary.accuracy * 100)}</b>
                {last.summary.failed && ', canların bitti'}
              </p>
            )}
            {probe ? (
              <>
                <button className="btn boss-go" onClick={play} data-placement-next={probe.lesson.id}>
                  ▶ {sectionOf(probe.section).title}: {probe.label}
                </button>
                <button className="btn btn-secondary btn-small" onClick={skip} data-placement-skip>
                  Bunu bilmiyorum, geç
                </button>
                <button className="link" onClick={finish}>
                  Sınavı burada bitir
                </button>
              </>
            ) : (
              <button className="btn boss-go" onClick={finish} data-placement-done>
                Sonuçları gör
              </button>
            )}
          </>
        )}
      </section>
    </div>
  )
}
