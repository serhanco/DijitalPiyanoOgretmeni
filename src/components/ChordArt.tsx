// Akor okuma pictures: chords written on the treble staff, the bass staff or
// both, stacked (whole notes, a second's upper note beside the lower, the
// accidentals in columns) or broken (beamed eighths in the order played),
// with the reader's marks: the root, the gap of an inversion (the second of
// an inverted seventh), root-third-fifth beside the notes, a snowman of the
// same notes, the lowest note. A
// broken chord can glide together into the block it makes: once a question
// is answered (`gather`), or over and over on a card ('loop'). Plain SVG.

import type { CSSProperties } from 'react'
import { chordTones, toneWords } from '../music/chords'
import { LETTERS } from '../music/notes'
import type { ChordArtItem, Illustration } from '../games/theory/quiz'
import { readChord } from '../games/reading/read'
import { type ArtNote, stacked } from '../games/reading/voicing'

const GAP = 10
const INK = '#3c3c3c'
const ROOT = '#ff9600'
const LOW = '#1cb0f6'
const SOFT = '#777'
/** SMuFL accidentals (Bravura): double flat, flat, natural, sharp, double sharp. */
const ACC_GLYPHS: Record<number, string> = { [-2]: '\uE264', [-1]: '\uE260', 0: '\uE261', 1: '\uE262', 2: '\uE263' }
/** The bottom line of each staff as a diatonic index, and where its clef glyph sits. */
const STAVES = {
  treble: { bottom: 5 * 7 + 2, glyph: '\uE050', step: 2 },
  bass: { bottom: 3 * 7 + 4, glyph: '\uE062', step: 6 },
}
const STEP_X = 27
/** The narrowest staff drawn: a single chord sits in its middle. */
const MIN_WIDTH = 170
/** SMuFL brace: one em (a staff's height) tall, stretched to the grand staff. */
const BRACE = '\uE000'
const ITEM_GAP = 26

type StaffNo = 0 | 1

interface Placed {
  note: ArtNote
  staff: StaffNo
  step: number
  y: number
  x: number
  /** Drawn with its accidental (the first time a note is written in the item), at `accX`. */
  acc: boolean
  accX: number
  colour: string
  /** Broken chords: how far the note glides to its place in the block. */
  dx: number
}

interface ItemLayout {
  item: ChordArtItem
  placed: Placed[]
  centre: number
  left: number
  right: number
  /** Broken chords: the stems and beams, per run of notes on one staff. */
  beams: { stems: { x: number; y1: number; y2: number }[]; y: number; x1: number; x2: number }[]
  extras: React.ReactNode[]
}

const indexOf = (n: ArtNote) => (n.octave + 1) * 7 + LETTERS.indexOf(n.letter)

/** Seconds side by side: going up, a note a step above a note in the column moves beside it. */
function offsets(steps: number[]): boolean[] {
  const out: boolean[] = []
  steps.forEach((s, i) => {
    out.push(i > 0 && s - steps[i - 1] === 1 && !out[i - 1])
  })
  return out
}

/** Accidental columns, top note first: a column is shared by accidentals at least a sixth apart. */
function accColumns(steps: number[], has: boolean[]): number[] {
  const cols: number[] = steps.map(() => -1)
  const used: number[][] = []
  const order = steps.map((_, i) => i).sort((a, b) => steps[b] - steps[a])
  for (const i of order) {
    if (!has[i]) continue
    let c = 0
    while (used[c]?.some((s) => Math.abs(s - steps[i]) < 6)) c++
    ;(used[c] ??= []).push(steps[i])
    cols[i] = c
  }
  return cols
}

export function ChordArt({
  staff,
  items,
  gather = false,
}: Extract<Illustration, { kind: 'chords' }> & { gather?: boolean | 'loop' }) {
  const grand = staff === 'grand'
  // y of each staff's bottom line: the treble staff on top, the bass staff 6 spaces below it.
  const bases: [number, number] = grand ? [80, 180] : [80, 80]
  const kinds = grand ? (['treble', 'bass'] as const) : ([staff, staff] as const)
  const staffOf = (n: ArtNote): StaffNo => (grand ? (n.staff ?? (n.midi < 60 ? 1 : 0)) : 0)
  const stepOf = (n: ArtNote, s: StaffNo) => indexOf(n) - STAVES[kinds[s]].bottom
  const yOf = (s: StaffNo, step: number) => bases[s] - (step * GAP) / 2

  // The system line and the brace of the grand staff come before the clefs.
  const lineX = grand ? 25 : 4
  const clefX = grand ? 29 : 8
  // Every item is laid out from the same origin, then moved into its place in the row.
  const x = 0
  const layouts: ItemLayout[] = items.map((item) => {
    const reading = readChord(stacked(item.notes), { sixths: item.sixths })
    const tones = reading ? chordTones(reading.root, reading.quality, 4) : []
    const partOf = (n: ArtNote) => tones.findIndex((t) => t.letter === n.letter && t.acc === n.acc)
    const lowest = Math.min(...item.notes.map((n) => n.midi))
    const marks = new Set(item.marks ?? [])
    const colourOf = (n: ArtNote, i: number) =>
      item.pointer === i || (marks.has('root') && partOf(n) === 0)
        ? ROOT
        : marks.has('bass') && n.midi === lowest
          ? LOW
          : INK
    const extras: React.ReactNode[] = []
    const left = x

    if (!item.broken) {
      // Block chord: one column per staff, seconds beside, accidentals in columns to the left.
      const placed: Placed[] = []
      let accW = 0
      const perStaff = ([0, 1] as StaffNo[]).map((s) =>
        item.notes.map((n, i) => ({ n, i })).filter(({ n }) => staffOf(n) === s),
      )
      const columns = perStaff.map((list) => {
        const steps = list.map(({ n }) => stepOf(n, staffOf(n)))
        const has = list.map(({ n }) => n.acc !== 0)
        const cols = accColumns(steps, has)
        accW = Math.max(accW, (Math.max(-1, ...cols) + 1) * 11)
        return { list, steps, offs: offsets(steps), cols }
      })
      const head = x + accW + 12
      let wide = false
      columns.forEach(({ list, steps, offs, cols }) =>
        list.forEach(({ n, i }, k) => {
          const s = staffOf(n)
          if (offs[k]) wide = true
          placed.push({
            note: n,
            staff: s,
            step: steps[k],
            y: yOf(s, steps[k]),
            x: head + (offs[k] ? 15 : 0),
            acc: n.acc !== 0,
            // Accidentals sit in their columns, left of the heads.
            accX: head - 16 - cols[k] * 11,
            colour: colourOf(n, i),
            dx: 0,
          })
        }),
      )
      let right = head + 9 + (wide ? 15 : 0)
      const sorted = [...placed].sort((a, b) => a.note.midi - b.note.midi)

      if (marks.has('gap')) {
        // The fourth between two neighbours of the stack, bracketed on the right: the root sits just above it.
        for (let k = 1; k < sorted.length; k++) {
          const [lo, hi] = [sorted[k - 1], sorted[k]]
          if (lo.staff !== hi.staff || hi.step - lo.step !== 3) continue
          const bx = right + 5
          extras.push(
            <g key={`gap${k}`} className="chord-gap">
              <path d={`M${bx} ${hi.y} h5 V${lo.y} h-5`} fill="none" stroke={LOW} strokeWidth={2} />
              <text x={bx + 9} y={(hi.y + lo.y) / 2 + 4} fontSize={10.5} fontWeight={800} fill={LOW}>
                boşluk
              </text>
            </g>,
          )
          right = Math.max(right, bx + 48)
        }
      }
      if (marks.has('second')) {
        // A seventh chord's second (two neighbours a step apart), bracketed on the right: its upper note is the root.
        for (let k = 1; k < sorted.length; k++) {
          const [lo, hi] = [sorted[k - 1], sorted[k]]
          if (lo.staff !== hi.staff || hi.step - lo.step !== 1) continue
          const bx = right + 5
          extras.push(
            <g key={`second${k}`} className="chord-gap">
              <path d={`M${bx} ${hi.y} h5 V${lo.y} h-5`} fill="none" stroke={LOW} strokeWidth={2} />
              <text x={bx + 9} y={(hi.y + lo.y) / 2 + 4} fontSize={10.5} fontWeight={800} fill={LOW}>
                ikili
              </text>
            </g>,
          )
          right = Math.max(right, bx + 36)
        }
      }
      if (marks.has('root')) {
        const root = sorted.find((p) => partOf(p.note) === 0)
        if (root) {
          const onLeft = marks.has('gap') || marks.has('second')
          extras.push(
            <text
              key="root"
              x={onLeft ? left - 2 : right + 6}
              y={root.y + 4}
              textAnchor={onLeft ? 'end' : 'start'}
              fontSize={11}
              fontWeight={800}
              fill={ROOT}
            >
              kök
            </text>,
          )
          if (!onLeft) right += 30
        }
      }
      if (marks.has('parts')) {
        // Kök, üçlü, beşli; ikili or dörtlü in a suspended chord, dokuzlu in a ninth chord.
        const words = reading ? toneWords(reading.quality).map((w) => w.toLocaleLowerCase('tr')) : []
        sorted.forEach((p, k) => {
          const part = partOf(p.note)
          if (part < 0) return
          extras.push(
            <text
              key={`part${k}`}
              x={right + 6}
              y={p.y + 4}
              fontSize={11}
              fontWeight={800}
              fill={part === 0 ? ROOT : SOFT}
            >
              {words[part]}
            </text>,
          )
        })
        right += 48
      }
      if (marks.has('snowman') && sorted.length <= 4) {
        const sx = right + 18
        extras.push(<Snowman key="snow" x={sx} ys={sorted.map((p) => p.y)} />)
        right = sx + 16
      }
      return { item, placed, centre: head, left, right, beams: [], extras }
    }

    // Broken chord: the notes in the order played, each with its accidental the first time it is written.
    const seen = new Set<string>()
    const placed: Placed[] = []
    let cx = x + 6
    item.notes.forEach((n, i) => {
      const s = staffOf(n)
      const id = `${s}${n.letter}${n.octave}`
      const acc = n.acc !== 0 && !seen.has(id)
      seen.add(id)
      if (acc) cx += 12
      const step = stepOf(n, s)
      placed.push({
        note: n,
        staff: s,
        step,
        y: yOf(s, step),
        x: cx + 6,
        acc,
        accX: cx - 12,
        colour: colourOf(n, i),
        dx: 0,
      })
      cx += STEP_X
    })
    const right = cx - STEP_X + 18
    // Where each note lands when the chord is gathered: the block at the item's centre.
    const centre = (left + right) / 2
    if (item.collapse) {
      const block = stacked(item.notes)
      for (const s of [0, 1] as StaffNo[]) {
        const inStaff = block.filter((n) => staffOf(n) === s)
        const offs = offsets(inStaff.map((n) => stepOf(n, s)))
        for (const p of placed) {
          if (p.staff !== s) continue
          const k = inStaff.findIndex((n) => n.midi === p.note.midi)
          p.dx = centre + (offs[k] ? 15 : 0) - p.x
        }
      }
    }
    // Stems and one beam per run of notes on the same staff.
    const beams: ItemLayout['beams'] = []
    let run: Placed[] = []
    const flush = () => {
      if (!run.length) return
      const avgStep = run.reduce((a, p) => a + p.step, 0) / run.length
      const up = avgStep < 4
      const ys = run.map((p) => p.y)
      const y = up ? Math.min(...ys) - 30 : Math.max(...ys) + 30
      const stems = run.map((p) => ({ x: p.x + (up ? 6.4 : -6.4), y1: p.y, y2: y }))
      beams.push({ stems, y, x1: stems[0].x, x2: stems[stems.length - 1].x })
      run = []
    }
    for (const p of placed) {
      if (run.length && run[run.length - 1].staff !== p.staff) flush()
      run.push(p)
    }
    flush()
    // The root and the lowest note are marked by their colours.
    return { item, placed, centre, left, right, beams, extras }
  })

  // The items one after another, after the clef; a short row sits in the middle of the staff.
  const start = clefX + 44
  let cursor = start
  const bys: number[] = []
  for (const l of layouts) {
    bys.push(cursor - l.left)
    cursor = l.right + bys[bys.length - 1] + ITEM_GAP
  }
  const content = cursor - ITEM_GAP + 14
  const width = Math.max(MIN_WIDTH, content)
  const centring = (width - content) / 2
  const shifted = layouts.map((l, i) => ({ ...l, by: bys[i] + centring }))

  // Vertical extent: the staves with their clefs (the treble clef reaches out of its staff), the notes,
  // the stems; labels above, captions below.
  const staffTop = yOf(0, 8)
  const staffBottom = grand ? bases[1] : bases[0]
  const ys = shifted.flatMap((l) => [...l.placed.map((p) => p.y), ...l.beams.flatMap((b) => [b.y])])
  const trebleTop = kinds[0] === 'treble'
  const trebleBottom = kinds[grand ? 1 : 0] === 'treble'
  const top = Math.min(staffTop - (trebleTop ? 17 : 12), ...ys.map((y) => y - 10))
  const bottom = Math.max(staffBottom + (trebleBottom ? 19 : 12), ...ys.map((y) => y + 10))
  const hasLabel = items.some((i) => i.label)
  const hasCaption = items.some((i) => i.caption)
  const labelY = top - 6
  const captionY = bottom + 16
  const vTop = hasLabel ? labelY - 16 : top - 2
  const vBottom = hasCaption ? captionY + 6 : bottom + 2

  const ledgers = (p: Placed) => {
    const out: number[] = []
    for (let s = -2; s >= p.step; s -= 2) out.push(s)
    for (let s = 10; s <= p.step; s += 2) out.push(s)
    return out.map((s) => (
      <line
        key={s}
        x1={p.x - 11}
        x2={p.x + 11}
        y1={yOf(p.staff, s)}
        y2={yOf(p.staff, s)}
        stroke={INK}
        strokeWidth={1.3}
      />
    ))
  }

  return (
    <svg
      viewBox={`0 ${vTop} ${width} ${vBottom - vTop}`}
      className="art art-chords"
      role="img"
      aria-label={items.map((i) => i.label ?? 'akor').join(', ')}
      data-chords={items.length}
    >
      {([0, 1] as StaffNo[]).slice(0, grand ? 2 : 1).map((s) => (
        <g key={s}>
          {[0, 2, 4, 6, 8].map((step) => (
            <line
              key={step}
              x1={lineX}
              x2={width - 4}
              y1={yOf(s, step)}
              y2={yOf(s, step)}
              stroke={INK}
              strokeWidth={1.3}
            />
          ))}
          <text x={clefX} y={yOf(s, STAVES[kinds[s]].step)} fontSize={GAP * 4} fontFamily="Bravura" fill={INK}>
            {STAVES[kinds[s]].glyph}
          </text>
        </g>
      ))}
      {grand && (
        <g>
          <line x1={lineX} x2={lineX} y1={yOf(0, 8)} y2={bases[1]} stroke={INK} strokeWidth={1.6} />
          <text
            fontSize={GAP * 4}
            fontFamily="Bravura"
            fill={INK}
            transform={`translate(4 ${bases[1]}) scale(1.6 ${(bases[1] - yOf(0, 8)) / (GAP * 4)})`}
          >
            {BRACE}
          </text>
        </g>
      )}
      {shifted.map((l, i) => {
        const gathers = l.item.collapse && l.item.broken
        return (
          <g
            key={i}
            transform={`translate(${l.by} 0)`}
            className={`chord-item ${gathers ? (gather === 'loop' ? 'gather-loop' : gather ? 'gathered' : 'gather-ready') : ''}`}
            data-broken={l.item.broken ? 'true' : undefined}
          >
            {l.item.label && (
              <text
                x={l.item.broken ? (l.left + l.right) / 2 : l.centre + 4}
                y={labelY}
                textAnchor="middle"
                fontSize={13}
                fontWeight={800}
                fill={INK}
              >
                {l.item.label}
              </text>
            )}
            {l.item.caption && (
              <text
                x={l.item.broken ? (l.left + l.right) / 2 : l.centre + 4}
                y={captionY}
                textAnchor="middle"
                fontSize={11}
                fill={SOFT}
              >
                {l.item.caption}
              </text>
            )}
            {l.beams.map((b, k) => (
              <g key={`b${k}`} className="chord-stem">
                {b.stems.map((st, j) => (
                  <line key={j} x1={st.x} x2={st.x} y1={st.y1} y2={st.y2} stroke={INK} strokeWidth={1.6} />
                ))}
                {b.stems.length > 1 && (
                  <line x1={b.x1} x2={b.x2} y1={b.y} y2={b.y} stroke={INK} strokeWidth={4.6} strokeLinecap="butt" />
                )}
              </g>
            ))}
            {l.placed.map((p, k) => {
              const style = { '--dx': `${p.dx}px` } as CSSProperties
              return (
                <g key={k} className="chord-note" style={style} data-midi={p.note.midi}>
                  {ledgers(p)}
                  {p.acc && (
                    <text x={p.accX} y={p.y} fontSize={GAP * 4} fontFamily="Bravura" fill={p.colour}>
                      {ACC_GLYPHS[p.note.acc]}
                    </text>
                  )}
                  <ellipse
                    cx={p.x}
                    cy={p.y}
                    rx={7.4}
                    ry={5.2}
                    transform={`rotate(-22 ${p.x} ${p.y})`}
                    fill={l.item.broken ? p.colour : 'none'}
                    stroke={p.colour}
                    strokeWidth={l.item.broken ? 1 : 2.4}
                  />
                </g>
              )
            })}
            {l.extras}
          </g>
        )
      })}
    </svg>
  )
}

/** Kardan adam: a ball at each note's height, the hat on the top one. */
function Snowman({ x, ys }: { x: number; ys: number[] }) {
  const balls = [...ys].sort((a, b) => b - a)
  const r = (i: number) => 7.5 - i * 1.2
  const top = balls[balls.length - 1]
  const tr = r(balls.length - 1)
  return (
    <g className="snowman">
      {balls.map((y, i) => (
        <circle key={i} cx={x} cy={y} r={r(i)} fill="#fff" stroke={INK} strokeWidth={1.5} />
      ))}
      <rect x={x - tr + 1} y={top - tr - 7} width={2 * tr - 2} height={6} rx={1} fill={INK} />
      <rect x={x - tr - 2} y={top - tr - 2} width={2 * tr + 4} height={2} rx={1} fill={INK} />
      <circle cx={x - 2} cy={top - 1} r={0.9} fill={INK} />
      <circle cx={x + 2} cy={top - 1} r={0.9} fill={INK} />
      <path d={`M${x} ${top + 1} l5 1 l-5 1 z`} fill={ROOT} />
      {balls.length > 2 && (
        <g stroke={SOFT} strokeWidth={1.3} strokeLinecap="round">
          <path d={`M${x - r(1)} ${balls[1]} l-7 -4`} />
          <path d={`M${x + r(1)} ${balls[1]} l7 -4`} />
        </g>
      )}
    </g>
  )
}
