// Akor Okuma Atölyesi: a level's practical tips, for reading and for playing,
// some with a small picture (fingers under the notes). Lazy: it brings the
// notation with it only when the learner opens the tips.

import { TIP_KIND_NAMES, tipsOf, type ReadingTip } from '../games/reading/tips'
import { TheoryArt } from './TheoryArt'

export default function ReadingTips({ level }: { level: number }) {
  const tips = tipsOf(level)
  const groups = (['read', 'play'] as const).map((kind) => [kind, tips.filter((t) => t.kind === kind)] as const)
  return (
    <div className="reading-tips-body">
      {groups.map(
        ([kind, list]) =>
          list.length > 0 && (
            <div key={kind} className="reading-tips-group" data-tips={kind}>
              <h3>
                {kind === 'read' ? '👓' : '🎹'} {TIP_KIND_NAMES[kind]}
              </h3>
              {list.map((t: ReadingTip) => (
                <article key={t.id} className="reading-tip-card" data-tip={t.id}>
                  <b>{t.title}</b>
                  <p>{t.text}</p>
                  {t.art && <TheoryArt art={t.art} />}
                </article>
              ))}
            </div>
          ),
      )}
    </div>
  )
}
