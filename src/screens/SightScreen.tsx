// Deşifre: the practice pieces of every level, the same each time, for
// whoever wants more than today's piece. Levels up to the learner's own are open.

import { useEffect, useState } from 'react'
import { Icon } from '../components/icons/Icon'
import { LessonPeek } from '../components/LessonPeek'
import { SIGHT_LEVELS } from '../games/sight/generate'
import { NEW_SIGHT, practiceSight } from '../games/sight/lessons'
import type { NoteLesson } from '../games/noteHunter/lessons'
import { useProfile } from '../state/profile'
import { useSettings } from '../state/settings'

interface Props {
  onStart: (lesson: NoteLesson) => void
  onBack: () => void
  last?: string
}

export function SightScreen({ onStart, onBack, last }: Props) {
  const lessons = useProfile((s) => s.lessons)
  const sight = useProfile((s) => s.sight) ?? NEW_SIGHT
  const testMode = useSettings((s) => s.testMode)
  const bestStars = (id: string) => lessons[id]?.bestStars ?? 0
  const [peek, setPeek] = useState<NoteLesson | null>(null)

  useEffect(() => {
    const row = last && document.querySelector(`[data-sight="${last}"]`)
    if (row) row.scrollIntoView({ block: 'center' })
    else window.scrollTo({ top: 0 })
  }, [last])

  return (
    <div className="salon etudes sight">
      <header className="salon-top">
        <button className="icon-btn" onClick={onBack} aria-label="Haritaya dön">
          ✕
        </button>
        <div>
          <h1>
            <Icon name="sight" size={36} /> Deşifre
          </h1>
          <p className="muted small">
            Deşifre, bir parçayı ilk kez görüp durmadan çalmak. Önce on saniye bak: tona, ilk notaya ve ritme. Sonra
            metronomla çal; yanlış basınca durma, sonraki notaya devam et. Seviyen: {sight.level}.
          </p>
        </div>
      </header>
      {SIGHT_LEVELS.map((def) => {
        const open = testMode || def.level <= sight.level
        return (
          <section key={def.level} className="card etude-level" data-level={def.level}>
            <h2>
              Seviye {def.level}: {def.title}
            </h2>
            <p className="small muted">
              {open
                ? `${def.bars} ölçü, ${def.time[0]}/${def.time[1]}, ${def.left ? 'iki el' : 'sağ el'}, ${def.bpm} vuruş`
                : `🔒 Günün Deşifresi'nde seviye ${def.level}'e ulaşınca açılır`}
            </p>
            {open && (
              <ol className="etude-list">
                {practiceSight(def.level).map((l) => {
                  const stars = bestStars(l.id)
                  return (
                    <li key={l.id}>
                      <button
                        className={`etude-row ${l.id === last ? 'back' : ''}`}
                        aria-label={l.title}
                        data-sight={l.id}
                        onClick={() => setPeek(l)}
                      >
                        <span className="etude-icon" aria-hidden>
                          <Icon name="sight" size={34} />
                        </span>
                        <span className="etude-text">
                          <b>{l.title}</b>
                          {/* Every piece of a level shares one description (the header says it): show the best score. */}
                          <span className="small muted">
                            {lessons[l.id]
                              ? `En iyi %${Math.round(lessons[l.id].bestAccuracy * 100)}`
                              : 'Henüz çalınmadı'}
                          </span>
                        </span>
                        <span className="etude-stars" aria-label={`${stars} yıldız`}>
                          {'★'.repeat(stars)}
                          <span className="muted">{'★'.repeat(3 - stars)}</span>
                        </span>
                      </button>
                    </li>
                  )
                })}
              </ol>
            )}
          </section>
        )
      })}
      {peek && (
        <LessonPeek
          lesson={peek}
          stars={bestStars(peek.id)}
          bestAccuracy={lessons[peek.id] ? lessons[peek.id].bestAccuracy : null}
          plays={lessons[peek.id]?.plays ?? 0}
          onStart={() => {
            setPeek(null)
            onStart(peek)
          }}
          onClose={() => setPeek(null)}
        />
      )}
    </div>
  )
}
