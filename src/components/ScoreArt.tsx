// A few bars of a piece's score as a theory card's picture (an étude, or a
// piece of the Akor Okuma Atölyesi): only some staves, a bar shaded with the
// notes of some of its beats coloured, chord names above bars. On an upright
// screen, bars too busy for one line are drawn in rows of two, at one scale,
// so the notes stay big enough to read. Its own chunk: the score view brings
// VexFlow.

import { type RefObject, useEffect, useMemo, useRef, useState } from 'react'
import { parseScore } from '../games/etudes/score'
import { type FigureArt, figureOf } from '../games/reading/patterns'
import { findPiece } from '../games/reading/pieces'
import type { Illustration } from '../games/theory/quiz'
import { lineWidth } from './scoreLayout'
import { type ScoreLabels, ScoreView } from './ScoreView'

type Props = Omit<Extract<Illustration, { kind: 'score' }>, 'kind' | 'labels' | 'answer' | 'solved'> & {
  labels?: ScoreLabels
}

const BOTH = [0, 1]
/** Bars on a row when the picture is split. */
const ROW_BARS = 2
/** A line is split when it would be drawn at less than this share of its size. */
const SPLIT_SCALE = 0.5

const range = ([a, b]: [number, number]) => Array.from({ length: b - a + 1 }, (_, i) => a + i)

/** The box's width on an upright screen (0 on a wide one, where the picture's height is what is short). */
function useUprightWidth(ref: RefObject<HTMLDivElement | null>) {
  const [width, setWidth] = useState(0)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const measure = () => setWidth(innerHeight > innerWidth ? el.clientWidth : 0)
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    addEventListener('resize', measure)
    return () => {
      ro.disconnect()
      removeEventListener('resize', measure)
    }
  }, [ref])
  return width
}

export default function ScoreArt({ piece, source, figure, bars, staves = BOTH, mark, labels }: Props) {
  const figureKey = figure ? JSON.stringify(figure) : ''
  const score = useMemo(() => {
    const from = source ?? (figureKey ? figureOf(JSON.parse(figureKey) as FigureArt).source : findPiece(piece)?.score)
    return from ? parseScore(from) : null
  }, [piece, source, figureKey])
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
  const box = useRef<HTMLDivElement>(null)
  const upright = useUprightWidth(box)
  const [first, last] = bars
  const rows = useMemo(() => {
    const one: [number, number][] = [[first, last]]
    if (!score || !upright || last - first < ROW_BARS) return one
    if (lineWidth(score, range([first, last]), staves) * SPLIT_SCALE <= upright) return one
    const out: [number, number][] = []
    for (let b = first; b <= last; b += ROW_BARS) out.push([b, Math.min(last, b + ROW_BARS - 1)])
    return out
  }, [score, upright, first, last, staves])
  // Every row as wide as the widest needs: one scale for the whole picture.
  const minWidth = useMemo(
    () => (score && rows.length > 1 ? Math.max(...rows.map((r) => lineWidth(score, range(r), staves))) : 0),
    [score, rows, staves],
  )
  if (!score) return null
  return (
    <div className={`art art-score${rows.length > 1 ? ' art-rows' : ''}`} data-piece={piece} ref={box}>
      {rows.map((row) => (
        <ScoreView
          key={row.join('-')}
          score={score}
          bars={row}
          staves={staves}
          current={mark ? mark.bar : -1}
          stateOf={(head) => (marked.has(head) ? 'current' : 'todo')}
          version={`art-${[...marked].join(',')}`}
          whole
          labels={stableLabels}
          minWidth={minWidth}
        />
      ))}
    </div>
  )
}
