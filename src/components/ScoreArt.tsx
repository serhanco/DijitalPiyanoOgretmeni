// A few bars of a piece's score as a theory card's picture (an étude, or a
// piece of the Akor Okuma Atölyesi): only some staves, a bar shaded with the
// notes of some of its beats coloured, chord names above bars. Its own
// chunk: the score view brings VexFlow.

import { useMemo } from 'react'
import { parseScore } from '../games/etudes/score'
import { findPiece } from '../games/reading/pieces'
import type { Illustration } from '../games/theory/quiz'
import { type ScoreLabels, ScoreView } from './ScoreView'

type Props = Omit<Extract<Illustration, { kind: 'score' }>, 'kind' | 'labels' | 'answer'> & { labels?: ScoreLabels }

const BOTH = [0, 1]

export default function ScoreArt({ piece, bars, staves = BOTH, mark, labels }: Props) {
  const score = useMemo(() => {
    const source = findPiece(piece)?.score
    return source ? parseScore(source) : null
  }, [piece])
  // The notes sounding in the marked beats, by the id their colour is looked up with.
  const marked = useMemo(() => {
    const out = new Set<number>()
    if (!score || !mark) return out
    const bar = score.bars[mark.bar]
    const start = bar.beat + (mark.from ?? 0)
    const end = bar.beat + (mark.to ?? bar.beats)
    for (const s of mark.staves ?? staves)
      for (const lane of score.staves[s].lanes)
        for (const e of lane[mark.bar] ?? [])
          if (e.kind === 'notes' && e.beat < end - 1e-9 && e.beat + e.beats > start + 1e-9)
            for (const n of e.notes) out.add(n.head)
    return out
  }, [score, mark, staves])
  // The same names come as a new object at every render of the screen: redraw only when they change.
  const labelKey = labels ? JSON.stringify(labels) : ''
  const stableLabels = useMemo(() => (labelKey ? (JSON.parse(labelKey) as ScoreLabels) : undefined), [labelKey])
  if (!score) return null
  return (
    <div className="art art-score" data-piece={piece}>
      <ScoreView
        score={score}
        bars={bars}
        staves={staves}
        current={mark ? mark.bar : -1}
        stateOf={(head) => (marked.has(head) ? 'current' : 'todo')}
        version={`art-${[...marked].join(',')}`}
        whole
        labels={stableLabels}
      />
    </div>
  )
}
