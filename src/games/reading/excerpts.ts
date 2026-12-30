// Chords read from real pieces: a bar (or some beats of it) of a score is
// shaded and its notes coloured; the learner names the chord they make. The
// notes are gathered from the score data (every note sounding in the window,
// tied and held ones too), so the tests can check each answer key against
// the notes as printed. Pure.

import type { SoundPart } from '../../audio/earSound'
import { chordTones, INVERSION_LABELS, type Inversion } from '../../music/chords'
import { parseScore, type ParsedScore, type ScoreEvent, type ScoreNote } from '../etudes/score'
import type { ChoiceQuestion, Illustration } from '../theory/quiz'
import type { Trap } from './meta'
import { findPiece } from './pieces'
import { bassAsRoot, otherColour, wrongChords } from './questions'
import { bassTone, letterSymbol, noteName, parseSymbol, readName } from './read'
import type { Excerpt } from './spec'

const parsed = new Map<string, ParsedScore>()

/** A piece's parsed score (parsed once). */
export function pieceScore(id: string): ParsedScore {
  let score = parsed.get(id)
  if (!score) {
    const source = findPiece(id)?.score
    if (!source) throw new Error(`No score for ${id}`)
    score = parseScore(source)
    parsed.set(id, score)
  }
  return score
}

/** The window read, in quarter beats from the piece's start. */
function windowOf(score: ParsedScore, ex: Excerpt): [number, number] {
  const bar = score.bars[ex.bar]
  const [from, to] = ex.beats ?? [bar.from - bar.beat, bar.beats]
  return [bar.beat + from, bar.beat + to]
}

/** The events with notes sounding in the excerpt's window, in time order. */
export function excerptEvents(score: ParsedScore, ex: Excerpt): ScoreEvent[] {
  const [start, end] = windowOf(score, ex)
  const staves = ex.from ?? ex.staves ?? score.staves.map((_, i) => i)
  const out: ScoreEvent[] = []
  for (const s of staves)
    for (const lane of score.staves[s].lanes)
      for (const e of lane[ex.bar] ?? [])
        if (e.kind === 'notes' && e.beat < end - 1e-9 && e.beat + e.beats > start + 1e-9) out.push(e)
  return out.sort((a, b) => a.beat - b.beat)
}

/** Every note sounding in the window. */
export const excerptNotes = (score: ParsedScore, ex: Excerpt): ScoreNote[] =>
  excerptEvents(score, ex).flatMap((e) => e.notes)

/** The window as it sounds: its notes in time order (a few, quickly), then all of them together. */
export function excerptSound(events: ScoreEvent[]): SoundPart[] {
  const unique = (midis: number[]) => [...new Set(midis)].sort((a, b) => a - b)
  const block: SoundPart = { notes: unique(events.flatMap((e) => e.notes.map((n) => n.midi))), together: true }
  const starts = new Set(events.map((e) => e.beat))
  if (starts.size === 1) return [block]
  // Struck notes only (a tied note goes on sounding), at most eight.
  const run = events.flatMap((e) => e.notes.filter((n) => n.head === n.id).map((n) => n.midi)).slice(0, 8)
  return [
    { notes: run, noteMs: 260 },
    { ...block, noteMs: 500 },
  ]
}

/** The bars as a picture: the window's bar shaded and its notes coloured; the chord's symbol once answered. */
export function excerptArt(score: ParsedScore, ex: Excerpt): Illustration {
  const [start, end] = windowOf(score, ex)
  const bar = score.bars[ex.bar]
  return {
    kind: 'score',
    piece: ex.piece,
    bars: ex.bars,
    ...(ex.staves && { staves: ex.staves }),
    mark: {
      bar: ex.bar,
      from: start - bar.beat,
      to: end - bar.beat,
      ...(ex.from && { staves: ex.from }),
    },
    ...(ex.labels && { labels: ex.labels }),
    answer: letterSymbol(parseSymbol(ex.chord)),
  }
}

const PROMPTS: Record<Excerpt['ask'], string> = {
  name: 'Renkli notalar hangi akoru çalıyor?',
  symbol: 'Renkli notaların akor sembolü hangisi?',
  inversion: 'Renkli notaların akoru hangi çevrimde?',
  root: 'Renkli notaların akorunun kökü hangisi?',
  count: 'Renkli notalarda kaç farklı nota var?',
}

/** A question on an excerpt. The right option comes first. */
export function excerptQuestion(ex: Excerpt, random: () => number): ChoiceQuestion {
  const score = pieceScore(ex.piece)
  const events = excerptEvents(score, ex)
  const notes = events.flatMap((e) => e.notes)
  const chord = parseSymbol(ex.chord)
  const tones = chordTones(chord.root, chord.quality, 4)
  const names = [...new Set([...notes].sort((a, b) => a.midi - b.midi).map(noteName))]
  const inv = chord.inversion ? `, ${INVERSION_LABELS[chord.inversion].toLowerCase()}` : ''
  let options: string[]
  let traps: Partial<Record<number, Trap>> = {}
  if (ex.ask === 'name') {
    const wrong = wrongChords(chord, 2, random)
    options = [readName(chord), ...wrong.map((w) => readName(w.chord))]
    wrong.forEach((w, i) => w.trap && (traps[i + 1] = w.trap))
  } else if (ex.ask === 'symbol') {
    const right = letterSymbol(chord)
    const tries: [string, Trap][] = [
      [letterSymbol(bassAsRoot(chord)), 'bass'],
      [letterSymbol({ ...chord, inversion: 0 }), 'inversion'],
      [letterSymbol(otherColour(chord)), 'colour'],
      // A chord in root position: the same chord over another of its notes.
      ...tones.flatMap((_, i): [string, Trap][] =>
        i === chord.inversion ? [] : [[letterSymbol({ ...chord, inversion: i as Inversion }), 'inversion']],
      ),
    ]
    options = [right]
    for (const [text, trap] of tries)
      if (!options.includes(text) && options.length < 3) {
        options.push(text)
        traps[options.length - 1] = trap
      }
  } else if (ex.ask === 'inversion') {
    const labels = INVERSION_LABELS.slice(0, tones.length)
    options = [labels[chord.inversion], ...labels.filter((_, i) => i !== chord.inversion)]
    traps = Object.fromEntries(options.slice(1).map((_, i) => [i + 1, 'inversion' as const]))
  } else if (ex.ask === 'root') {
    options = tones.map(noteName)
    const bass = noteName(bassTone(chord))
    traps = Object.fromEntries(options.flatMap((o, i) => (i > 0 && o === bass ? [[i, 'bass' as const]] : [])))
  } else {
    const n = names.length
    options = [n, n + 1, n - 1].map(String)
  }
  const said =
    ex.ask === 'count'
      ? `${names.length} farklı nota: ${names.join(', ')}.`
      : `Notaları topla: ${names.join(', ')}. ${readName(chord)}${inv} (${letterSymbol(chord)}).`
  return {
    type: 'choice',
    topic: ex.ask,
    prompt: PROMPTS[ex.ask],
    art: excerptArt(score, ex),
    options,
    answer: 0,
    explain: ex.hint ? `${ex.hint} ${said}` : said,
    read: { ask: ex.ask, chord, texture: 'piece', notes, piece: ex.piece, noCard: true, traps },
    solvedSound: excerptSound(events),
  }
}
