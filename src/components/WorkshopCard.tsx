import { READING_LESSONS } from '../games/reading/lessons'
import { openStars, unitDone } from '../progress/curriculum'
import { useProfile } from '../state/profile'
import { useSettings } from '../state/settings'
import { Icon } from './icons/Icon'

/** The map's way into the Akor Okuma Atölyesi: open once Başlangıç is done, like the Etüt Kitaplığı. */
export function WorkshopCard({ onOpen }: { onOpen: () => void }) {
  const lessons = useProfile((s) => s.lessons)
  const placed = useProfile((s) => s.placed)
  const testMode = useSettings((s) => s.testMode)
  const stars = (id: string) => (testMode ? 3 : (lessons[id]?.bestStars ?? 0))
  const starred = READING_LESSONS.filter((l) => (lessons[l.id]?.bestStars ?? 0) >= 1).length
  const open = testMode || starred > 0 || unitDone('basics', openStars(stars, placed))
  // Hidden until it opens, like the other cards.
  if (!open) return null
  return (
    <section className="salon-card workshop-card" data-node="workshop" aria-label="Akor Okuma Atölyesi">
      <span className="salon-card-icon" aria-hidden>
        <Icon name="workshop" size={44} />
      </span>
      <div className="salon-card-body">
        <h2>Akor Okuma Atölyesi</h2>
        <p>{`${starred}/${READING_LESSONS.length} ders`}</p>
        <p className="small muted">Akorları, çevrimleri ve arpejleri bir bakışta okumayı öğren; piyano gerekmez.</p>
      </div>
      <button className="btn btn-small" onClick={onOpen} aria-label="Akor Okuma Atölyesi’ne gir">
        Gir
      </button>
    </section>
  )
}
