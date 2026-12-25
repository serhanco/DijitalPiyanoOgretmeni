// A page of a melody in quarter notes (VexFlow), on one staff or on the
// grand staff. Played steps turn green, the current step is blue. Scale
// steps add a key signature, written accidentals and finger numbers.

import { useEffect, useRef, useState } from 'react'
import {
  Accidental,
  Annotation,
  AnnotationVerticalJustify,
  Articulation,
  Curve,
  Formatter,
  GhostNote,
  Renderer,
  Stave,
  StaveConnector,
  StaveHairpin,
  StaveNote,
  type Tickable,
  Voice,
} from 'vexflow/bravura'
import type { Step, StepNote } from '../games/melody/session'
import type { TouchStep } from '../games/touch/session'
import { type Clef, isBlackKey, letterOf, octaveOf, vexKey } from '../music/notes'
import { vexSpelled } from '../music/scales'
import { setStaffViewBox, staffBand, useCompactLandscape } from './staffCrop'

export type StepState = 'done' | 'current' | 'todo'

interface Props {
  steps: Step[]
  states: StepState[]
  /** Keys of the current step already played (the other hand is still due). */
  hit: number[]
  clef: Clef
  grand?: boolean
  /** Flash the current step red. */
  wrong?: boolean
  /** Dokunuş: draw the steps' dynamics, hairpins, legato slurs, staccato dots and pedal marks. */
  touch?: boolean
}

const WIDTH = 360
const HEIGHT = 140
const GRAND_HEIGHT = 230
const GRAND_Y: Record<Clef, number> = { treble: 5, bass: 105 }

const COLORS = { done: '#22a559', current: '#1cb0f6', wrong: '#ff4b4b', todo: '#2b2f3a' }
const FINGER_COLOR = '#6b7280'
const MARK_COLOR = '#2b2f3a'
/** Room under the staff for the dynamics and pedal marks. */
const TOUCH_ROOM = 30
const MARK_FONT = 'Georgia, Times New Roman, serif'

/** The pedal line under a step: lift (✱) after a direct pedal, press (Ped.) where one starts. */
function pedalText(steps: TouchStep[], i: number): string {
  const step = steps[i]
  const lift = steps[i - 1]?.pedal === 'direct' || step.pedal === 'change'
  const press = !!step.pedal
  return [lift ? '✱' : '', press ? 'Ped.' : ''].filter(Boolean).join(' ')
}

function markText(text: string, size: number, style: 'italic' | 'normal' = 'italic'): Annotation {
  const a = new Annotation(text)
    .setVerticalJustification(AnnotationVerticalJustify.BOTTOM)
    .setFont(MARK_FONT, size, 'bold', style)
  a.setStyle({ fillStyle: MARK_COLOR, strokeStyle: MARK_COLOR })
  return a
}
/** Finger numbers that need a thumb crossing stand out. */
const CROSS_COLOR = '#ff9600'
const accidentalSign = (acc: number) => (acc < 0 ? 'b'.repeat(-acc) : acc > 0 ? '#'.repeat(acc) : 'n')

const spelling = (n: StepNote) =>
  n.spelled
    ? { key: vexSpelled(n.spelled), letter: n.spelled.letter, octave: n.spelled.octave, acc: n.spelled.acc }
    : { key: vexKey(n.midi), letter: letterOf(n.midi), octave: octaveOf(n.midi), acc: isBlackKey(n.midi) ? 1 : 0 }

/** Legato slurs over each joined run and hairpins under each crescendo or decrescendo run. */
function drawTouchLines(ctx: ReturnType<Renderer['getContext']>, steps: TouchStep[], notes: (StaveNote | null)[]) {
  // A slur runs from a legato step to the step after the last one of the run.
  for (let i = 0; i < steps.length; i++) {
    if (steps[i].art !== 'legato' || steps[i - 1]?.art === 'legato') continue
    let end = i
    while (steps[end]?.art === 'legato') end++
    const from = notes[i]
    const to = notes[Math.min(end, steps.length - 1)]
    if (from && to && from !== to) new Curve(from, to, { thickness: 2 }).setContext(ctx).draw()
  }
  // A hairpin runs from the step before the first hairpin step to the last one.
  for (let i = 0; i < steps.length; i++) {
    const type = steps[i].hairpin
    if (!type || steps[i - 1]?.hairpin === type) continue
    let end = i
    while (steps[end + 1]?.hairpin === type) end++
    const first = notes[Math.max(0, i - 1)]
    const last = notes[end]
    if (!first || !last || first === last) continue
    new StaveHairpin(
      { firstNote: first, lastNote: last },
      type === 'cresc' ? StaveHairpin.type.CRESC : StaveHairpin.type.DECRESC,
    )
      .setPosition(4)
      .setRenderOptions({ height: 9, yShift: 6, leftShiftPx: -14, rightShiftPx: 4 })
      .setContext(ctx)
      .draw()
  }
}

let fontsReady: Promise<unknown> | null = null
function waitForFonts() {
  fontsReady ??= document.fonts ? document.fonts.load('30px Bravura').catch(() => undefined) : Promise.resolve()
  return fontsReady
}

export function MelodyStaff({ steps, states, hit, clef, grand = false, wrong = false, touch = false }: Props) {
  const ref = useRef<HTMLDivElement>(null)
  const [fontsLoaded, setFontsLoaded] = useState(false)
  const compact = useCompactLandscape()

  useEffect(() => {
    let alive = true
    waitForFonts().then(() => alive && setFontsLoaded(true))
    return () => {
      alive = false
    }
  }, [])

  const key = JSON.stringify([steps, states, hit, clef, grand, wrong, touch])

  useEffect(() => {
    const el = ref.current
    if (!el || !fontsLoaded) return
    el.innerHTML = ''
    // Dokunuş marks sit under the notes: a little more room below.
    const height = (grand ? GRAND_HEIGHT : HEIGHT) + (touch ? TOUCH_ROOM : 0)
    const renderer = new Renderer(el, Renderer.Backends.SVG)
    renderer.resize(WIDTH, height)
    const ctx = renderer.getContext()

    const clefs: Clef[] = grand ? ['treble', 'bass'] : [clef]
    const keySig = steps[0]?.keySig
    const staves = clefs.map((c) => {
      const stave = grand ? new Stave(24, GRAND_Y[c], WIDTH - 32) : new Stave(8, 20, WIDTH - 16)
      stave.addClef(c)
      if (keySig) stave.addKeySignature(keySig)
      stave.setContext(ctx).draw()
      return stave
    })
    if (grand)
      for (const type of [StaveConnector.type.BRACE, StaveConnector.type.SINGLE_LEFT, StaveConnector.type.SINGLE_RIGHT])
        new StaveConnector(staves[0], staves[1]).setType(type).setContext(ctx).draw()

    // Dokunuş marks go on one note of each step: the bottom staff's when it has one.
    const touchSteps = steps as TouchStep[]
    const markNotes: (StaveNote | null)[] = steps.map(() => null)
    const markClef = (step: Step): Clef =>
      grand && step.notes.some((n) => n.clef === 'bass') ? 'bass' : (step.notes[0]?.clef ?? clef)

    const voices = clefs.map((c) => {
      // An accidental lasts for the page (one bar), starting from the key signature.
      const keyAcc = steps[0]?.keyAcc
      const inForce = new Map<string, number>()
      const tickables: Tickable[] = steps.map((step, i) => {
        const notes = step.notes.filter((n) => n.clef === c).sort((a, b) => a.midi - b.midi)
        if (!notes.length) return new GhostNote({ duration: 'q' })
        const spelled = notes.map(spelling)
        const sn = new StaveNote({ keys: spelled.map((n) => n.key), duration: 'q', clef: c, autoStem: true })
        spelled.forEach((n, k) => {
          const id = `${n.letter}${n.octave}`
          const current = inForce.get(id) ?? keyAcc?.[n.letter] ?? 0
          if (current !== n.acc) sn.addModifier(new Accidental(accidentalSign(n.acc)), k)
          inForce.set(id, n.acc)
        })
        notes.forEach((n) => {
          if (!n.finger) return
          const finger = new Annotation(String(n.finger))
            .setVerticalJustification(c === 'bass' ? AnnotationVerticalJustify.BOTTOM : AnnotationVerticalJustify.TOP)
            .setFont('Nunito Variable, Nunito, sans-serif', 13, 'bold')
          const color = n.cross ? CROSS_COLOR : FINGER_COLOR
          finger.setStyle({ fillStyle: color, strokeStyle: color })
          sn.addModifier(finger, 0)
        })
        if (touch && markClef(step) === c) {
          markNotes[i] = sn
          const t = touchSteps[i]
          if (t.dyn) sn.addModifier(markText(t.dyn, 17), 0)
          const pedal = pedalText(touchSteps, i)
          if (pedal) sn.addModifier(markText(pedal, 12), 0)
        }
        if (touch && touchSteps[i].art === 'staccato')
          sn.addModifier(new Articulation('a.').setPosition(sn.getStemDirection() === 1 ? 4 : 3), 0)
        const state = states[i]
        const color = state === 'current' && wrong ? COLORS.wrong : COLORS[state]
        sn.setStyle({ fillStyle: color, strokeStyle: color })
        if (state === 'current')
          notes.forEach(
            (n, k) => hit.includes(n.midi) && sn.setKeyStyle(k, { fillStyle: COLORS.done, strokeStyle: COLORS.done }),
          )
        return sn
      })
      return new Voice({ numBeats: Math.max(1, steps.length), beatValue: 4 }).setStrict(false).addTickables(tickables)
    })
    // One formatter for both staves keeps the hands' notes in line.
    const formatter = new Formatter()
    for (const v of voices) formatter.joinVoices([v])
    // A key signature takes room: format into what is left of the staff.
    const room = keySig
      ? Math.min(...staves.map((st) => st.getNoteEndX() - st.getNoteStartX())) - 16
      : WIDTH - (grand ? 100 : 80)
    formatter.format(voices, room)
    voices.forEach((v, i) => v.draw(ctx, staves[i]))
    if (touch) drawTouchLines(ctx, touchSteps, markNotes)

    const svg = el.querySelector('svg')
    if (svg) {
      // Landscape phone: crop to the staves and notes, with room for the finger numbers.
      const notes = voices.flatMap((v) => v.getTickables()).filter((t): t is StaveNote => t instanceof StaveNote)
      setStaffViewBox(
        svg,
        WIDTH,
        height,
        compact ? staffBand(staves, notes, 20, touch ? 20 + TOUCH_ROOM : 20) : undefined,
      )
      svg.removeAttribute('width')
      svg.removeAttribute('height')
      svg.style.removeProperty('width')
      svg.style.removeProperty('height')
      svg.setAttribute('role', 'img')
      svg.setAttribute('aria-label', 'Çalınacak melodi')
    }
    // `key` stands for every prop the drawing reads.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, fontsLoaded, compact])

  return <div className="staff" ref={ref} />
}
