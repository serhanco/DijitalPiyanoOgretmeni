// Akor Okuma Atölyesi: the levels of chord-reading lessons, each lesson
// opening after the one before it, as in the Etüt Kitaplığı. Notiş wears
// reading glasses; the header gives the learner's reading time lately.

import { lazy, Suspense, useEffect, useState } from 'react'
import { FoldCapsule } from '../components/FoldCapsule'
import { Icon } from '../components/icons/Icon'
import { LessonPeek } from '../components/LessonPeek'
import { Mascot } from '../components/Mascot'
import type { NoteLesson } from '../games/noteHunter/lessons'
import { READING_LEVELS, readingOpen } from '../games/reading/lessons'
import { tipsOf } from '../games/reading/tips'
import { readingSpeed } from '../progress/history'
import { foldPath } from '../progress/mapFold'
import { useProfile } from '../state/profile'
import { useSettings } from '../state/settings'

interface Props {
  onStart: (lesson: NoteLesson) => void
  onBack: () => void
  /** The lesson played last: the list comes back at it. */
  last?: string
}

/** Folds of finished lessons the learner opened, kept while the app runs. */
const openedFolds = new Set<string>()

/** The tips bring the notation with them: loaded when a level's tips are opened. */
const ReadingTips = lazy(() => import('../components/ReadingTips'))

export function WorkshopScreen({ onStart, onBack, last }: Props) {
  const lessons = useProfile((s) => s.lessons)
  const testMode = useSettings((s) => s.testMode)
  const bestStars = (id: string) => lessons[id]?.bestStars ?? 0
  const open = (id: string) => testMode || readingOpen(id, bestStars)
  const [peek, setPeek] = useState<NoteLesson | null>(null)
  const [speed, setSpeed] = useState<number | null>(null)
  const [tipsOpen, setTipsOpen] = useState<number | null>(null)
  const [, rerender] = useState(0)
  const toggleFold = (id: string) => {
    if (openedFolds.has(id)) openedFolds.delete(id)
    else openedFolds.add(id)
    rerender((n) => n + 1)
  }
  const next = READING_LEVELS.flatMap((l) => l.lessons).find((l) => open(l.id) && bestStars(l.id) === 0)

  useEffect(() => {
    const row = last && document.querySelector(`[data-reading="${last}"]`)
    if (row) row.scrollIntoView({ block: 'center' })
    else window.scrollTo({ top: 0 })
  }, [last])

  useEffect(() => {
    let alive = true
    readingSpeed()
      .then((ms) => alive && setSpeed(ms))
      .catch(() => undefined)
    return () => {
      alive = false
    }
  }, [])

  return (
    <div className="salon workshop">
      <header className="salon-top">
        <button className="icon-btn" onClick={onBack} aria-label="Haritaya dön">
          ✕
        </button>
        <div>
          <h1>
            <Icon name="workshop" size={36} /> Akor Okuma Atölyesi
          </h1>
          <p className="muted small">
            Çalmadan, yalnız okuyarak: akorun adı, kökü, çevrimi ve arpejler, kolaydan zora. Sorular her seferinde
            yeniden yazılır; bazıları Bach, Beethoven ve Chopin’in gerçek notalarından.
          </p>
        </div>
      </header>

      <section className="card workshop-intro">
        <Mascot outfit="reader" mood="think" size={72} />
        <div>
          <p>
            <b>Doğru ve hızlı okumak.</b> Yıldızlar doğruluğa göre verilir; acele etme. Okuma süren ayrıca ölçülür.
          </p>
          <p className="small muted" data-speed={speed ?? ''}>
            {speed === null
              ? 'İlk dersten sonra ortalama okuma süren burada görünecek.'
              : `Son derslerde ortalama okuma süren: ${(speed / 1000).toFixed(1).replace('.', ',')} sn.`}
          </p>
        </div>
      </section>

      {READING_LEVELS.map((level) => {
        const done = level.lessons.filter((l) => bestStars(l.id) >= 1).length
        return (
          <section key={level.level} className="card etude-level" data-level={level.level}>
            <h2>
              Seviye {level.level}: {level.title}
            </h2>
            <p className="small muted">
              {level.text} · {done}/{level.lessons.length}
            </p>
            <ol className="etude-list">
              {(testMode
                ? level.lessons.map((lesson) => ({ kind: 'node' as const, lesson }))
                : foldPath(
                    level.lessons,
                    (l) => bestStars(l.id) > 0,
                    (l) => l.id === last || l.id === next?.id,
                    openedFolds,
                  )
              ).map((item) => {
                if (item.kind !== 'node')
                  return (
                    <li key={item.id}>
                      <FoldCapsule
                        id={item.id}
                        lessons={item.lessons}
                        folded={item.kind === 'fold'}
                        stars={bestStars}
                        onToggle={() => toggleFold(item.id)}
                      />
                    </li>
                  )
                const l = item.lesson
                const ok = open(l.id)
                const stars = bestStars(l.id)
                return (
                  <li key={l.id}>
                    <button
                      className={`etude-row ${l.id === last ? 'back' : ''}`}
                      aria-label={l.title}
                      data-reading={l.id}
                      disabled={!ok}
                      onClick={() => setPeek(l)}
                    >
                      <span className="etude-icon" aria-hidden>
                        <Icon name={ok ? 'reading' : 'lock'} size={34} />
                      </span>
                      <span className="etude-text">
                        <b>{l.title}</b>
                        <span className="small muted">{l.description}</span>
                      </span>
                      <span className="etude-stars" aria-label={`${stars} yıldız`}>
                        {'★'.repeat(stars)}
                        <span className="muted">{'★'.repeat(3 - stars)}</span>
                      </span>
                    </button>
                  </li>
                )
              })}
              {level.post && (
                <li>
                  <button
                    className={`etude-row post-row ${level.post.id === last ? 'back' : ''}`}
                    aria-label={level.post.title}
                    data-reading={level.post.id}
                    disabled={!open(level.post.id)}
                    onClick={() => setPeek(level.post!)}
                  >
                    <span className="etude-icon" aria-hidden>
                      <Icon name={open(level.post.id) ? 'post' : 'lock'} size={34} />
                    </span>
                    <span className="etude-text">
                      <b>{level.post.title}</b>
                      <span className="small muted">
                        {open(level.post.id) ? level.post.description : 'Seviyenin son dersinden sonra açılır'}
                      </span>
                    </span>
                    <span className="etude-stars" aria-label={`${bestStars(level.post.id)} yıldız`}>
                      {'★'.repeat(bestStars(level.post.id))}
                      <span className="muted">{'★'.repeat(3 - bestStars(level.post.id))}</span>
                    </span>
                  </button>
                </li>
              )}
            </ol>
            {tipsOf(level.level).length > 0 && (
              <details
                className="reading-tips"
                data-tips-level={level.level}
                open={tipsOpen === level.level}
                onToggle={(e) => {
                  const isOpen = e.currentTarget.open
                  setTipsOpen((was) => (isOpen ? level.level : was === level.level ? null : was))
                }}
              >
                <summary>💡 Pratik ipuçları: okurken ve çalarken ({tipsOf(level.level).length})</summary>
                {tipsOpen === level.level && (
                  <Suspense fallback={<p className="small muted">Yükleniyor…</p>}>
                    <ReadingTips level={level.level} />
                  </Suspense>
                )}
              </details>
            )}
          </section>
        )
      })}

      <p className="small muted workshop-later">
        Sırada: üçleme arpejleri (Beethoven’ın Ay Işığı Sonatı) ve usta eserlerin akor haritaları. Akor Postası ve Hızlı
        Okuma Oyun Salonu’nda da var.
      </p>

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
