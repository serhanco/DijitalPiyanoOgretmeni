// Günün Deşifresi: the whole piece to look at before it starts, four bars a
// line, with a countdown. "Hazırım" starts it sooner.

import { useEffect, useState } from 'react'
import { Mascot } from '../../components/Mascot'
import { ScoreView } from '../../components/ScoreView'
import { SIGHT_PREVIEW_S } from '../../games/sight/lessons'
import { gameNow } from '../../input/gameClock'
import type { EtudeScore } from './etudeScore'

/** Bars a line: two stay readable on a phone. */
const LINE = 2

export function SightPreview({ etude, onDone }: { etude: EtudeScore; onDone: () => void }) {
  const [left, setLeft] = useState(SIGHT_PREVIEW_S)
  useEffect(() => {
    const start = gameNow()
    const id = window.setInterval(() => {
      const rest = Math.max(0, SIGHT_PREVIEW_S - Math.floor((gameNow() - start) / 1000))
      setLeft(rest)
      if (rest === 0) {
        clearInterval(id)
        onDone()
      }
    }, 200)
    return () => clearInterval(id)
  }, [onDone])
  const [from, to] = etude.bars
  const lines: [number, number][] = []
  for (let b = from; b <= to; b += LINE) lines.push([b, Math.min(to, b + LINE - 1)])
  return (
    <div className="sight-preview" data-sight-preview={left}>
      <div className="sight-preview-top">
        <Mascot mood="think" size={64} />
        <div>
          <p className="prompt">👀 Önce bak: {left}</p>
          <p className="small muted">Tonu, ilk notayı ve ritmi bul. Sonra metronomla durmadan çal.</p>
        </div>
        <button className="btn btn-small" onClick={onDone} data-sight-ready>
          Hazırım
        </button>
      </div>
      {lines.map((bars) => (
        <div className="staff-wrap sight-line" key={bars[0]}>
          <ScoreView
            score={etude.score}
            bars={bars}
            staves={etude.staves}
            current={-1}
            stateOf={() => 'todo'}
            version="preview"
            whole
          />
        </div>
      ))}
    </div>
  )
}
