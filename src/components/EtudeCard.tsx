import { ETUDE_LESSONS } from '../games/etudes/lessons'
import { openStars, unitDone } from '../progress/curriculum'
import { useProfile } from '../state/profile'
import { useSettings } from '../state/settings'
import { Icon } from './icons/Icon'

/** The map's way into the Etüt Kitaplığı: open once Başlangıç is done. */
export function EtudeCard({ onOpen }: { onOpen: () => void }) {
  const lessons = useProfile((s) => s.lessons)
  const placed = useProfile((s) => s.placed)
  const testMode = useSettings((s) => s.testMode)
  const stars = (id: string) => (testMode ? 3 : (lessons[id]?.bestStars ?? 0))
  const starred = ETUDE_LESSONS.filter((l) => (lessons[l.id]?.bestStars ?? 0) >= 1).length
  const open = testMode || starred > 0 || unitDone('basics', openStars(stars, placed))
  // Hidden until it opens: a new learner's map starts with the first lesson, not with locked cards.
  if (!open) return null
  return (
    <section className="salon-card etude-card" data-node="etudes" aria-label="Etüt Kitaplığı">
      <span className="salon-card-icon" aria-hidden>
        <Icon name="etudes" size={44} />
      </span>
      <div className="salon-card-body">
        <h2>Etüt Kitaplığı</h2>
        <p>{`${starred}/${ETUDE_LESSONS.length} etüt çalındı`}</p>
        <p className="small muted">Bach, Pleyel ve Czerny’nin gerçek notaları, partisyondan.</p>
      </div>
      <button className="btn btn-small" onClick={onOpen} aria-label="Etüt Kitaplığı’na gir">
        Gir
      </button>
    </section>
  )
}
