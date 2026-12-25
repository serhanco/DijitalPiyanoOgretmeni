import { useState } from 'react'
import { dayKey } from '../progress/gamification'
import { openStars, unitDone } from '../progress/curriculum'
import { dailySight, NEW_SIGHT, SIGHT_GOOD_DAYS } from '../games/sight/lessons'
import { sightLevel } from '../games/sight/generate'
import type { NoteLesson } from '../games/noteHunter/lessons'
import { useProfile } from '../state/profile'
import { useSettings } from '../state/settings'
import { Icon } from './icons/Icon'

/** Günün Deşifresi on the map: today's piece at the learner's level, open once Başlangıç is done. */
export function SightCard({ onStart, onOpen }: { onStart: (lesson: NoteLesson) => void; onOpen: () => void }) {
  const lessons = useProfile((s) => s.lessons)
  const placed = useProfile((s) => s.placed)
  const sight = useProfile((s) => s.sight) ?? NEW_SIGHT
  const testMode = useSettings((s) => s.testMode)
  const stars = (id: string) => (testMode ? 3 : (lessons[id]?.bestStars ?? 0))
  const open = testMode || sight.days > 0 || unitDone('basics', openStars(stars, placed))
  const [today] = useState(() => dayKey(new Date()))
  const played = sight.day === today
  const def = sightLevel(sight.level)
  return (
    <section className="salon-card sight-card" data-node="sight" data-level={sight.level} aria-label="Günün Deşifresi">
      <span className="salon-card-icon" aria-hidden>
        <Icon name="sight" size={44} />
      </span>
      <div className="salon-card-body">
        <h2>Günün Deşifresi</h2>
        <p>
          {!open
            ? '🔒 Başlangıç bitince açılır'
            : played
              ? `✓ Bugün çalındı · Seviye ${sight.level}`
              : `Seviye ${sight.level}: ${def.title}`}
        </p>
        <p className="small muted">
          Her gün yeni, kısa bir parça: ilk kez gör, durmadan çal.
          {open && sight.good > 0 && ` Üst seviyeye ${SIGHT_GOOD_DAYS - sight.good} iyi gün.`}
        </p>
        {open && (
          <button className="link small" onClick={onOpen} data-sight-levels>
            Seviye dersleri
          </button>
        )}
      </div>
      <button
        className="btn btn-small"
        onClick={() => onStart(dailySight(today, sight.level))}
        disabled={!open}
        data-sight-daily
        aria-label="Günün Deşifresi’ni çal"
      >
        {played ? 'Yine' : 'Çal'}
      </button>
    </section>
  )
}
