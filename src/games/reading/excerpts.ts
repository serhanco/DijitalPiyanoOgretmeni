// Chords read from real pieces: a bar (or some beats of it) of a score is
// shaded and its notes coloured; the learner names the chord they make. The
// notes are gathered from the score data (every note sounding in the window,
// tied and held ones too), so the tests can check each answer key against
// the notes as printed. Pure.

import type { SoundPart } from '../../audio/earSound'
import { colourKin, isColour } from './colour'
import { chordTones, INVERSION_LABELS, type Inversion } from '../../music/chords'
import { parseScore, type ParsedScore, type ScoreEvent, type ScoreNote } from '../etudes/score'
import type { ChoiceQuestion, Illustration } from '../theory/quiz'
import type { Trap } from './meta'
import { findPiece } from './pieces'
import {
  DEGREE_NAMES,
  degreeOf,
  findProgression,
  keyText,
  numeralOf,
  parseKey,
  PROGRESSIONS,
  SEVENTH_NUMERALS,
  TRIAD_NUMERALS,
} from './harmony'
import { LOOKALIKES, PATTERN_HINTS, PATTERNS } from './patterns'
import { bassAsRoot, otherColour, wrongChords } from './questions'
import { bassTone, letterSymbol, noteName, parseSymbol, type ReadChord, readChord, readName } from './read'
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

/** Every note sounding in the window; over a pedal point (`above`) all but the held bass. */
export function excerptNotes(score: ParsedScore, ex: Excerpt): ScoreNote[] {
  const notes = excerptEvents(score, ex).flatMap((e) => e.notes)
  if (!ex.above || !notes.length) return notes
  const low = Math.min(...notes.map((n) => n.midi))
  return notes.filter((n) => n.midi !== low)
}

/** The chord a bar's notes make, read as a reader does (the lowest note the bass). */
export function barChord(score: ParsedScore, bar: number, above = false): ReadChord | null {
  const notes: ScoreNote[] = []
  for (const st of score.staves)
    for (const lane of st.lanes) for (const e of lane[bar] ?? []) if (e.kind === 'notes') notes.push(...e.notes)
  const low = Math.min(...notes.map((n) => n.midi))
  return readChord(above ? notes.filter((n) => n.midi !== low) : notes)
}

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

/** The chord as written above the bar: over a pedal point in root position (the held bass is no chord tone). */
const shownChord = (ex: Excerpt): ReadChord => {
  const chord = parseSymbol(ex.chord)
  return ex.above ? { ...chord, inversion: 0 } : chord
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
    answer: letterSymbol(shownChord(ex)),
  }
}

const PROMPTS: Record<Excerpt['ask'], string> = {
  name: 'Renkli notalar hangi akoru çalıyor?',
  symbol: 'Renkli notaların akor sembolü hangisi?',
  inversion: 'Renkli notaların akoru hangi çevrimde?',
  root: 'Renkli notaların akorunun kökü hangisi?',
  count: 'Renkli notalarda kaç farklı nota var?',
  degree: 'Renkli notaların akoru kaçıncı derece?',
  pattern: 'Renkli ölçüde hangi eşlik kalıbı var?',
  find: 'Hangi ölçüde',
  progression: 'Bu dört ölçü hangi ilerleme?',
  pedal: 'Bastaki tutulan nota hangisi?',
}

const shuffled = <T>(items: T[], random: () => number): T[] => {
  const out = [...items]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

/** Questions on a whole excerpt rather than on one chord: the pattern, the bar that holds a chord, the progression, the pedal. */
function wholeQuestion(ex: Excerpt, score: ParsedScore, random: () => number): ChoiceQuestion {
  const chord = parseSymbol(ex.chord)
  const [first, last] = ex.bars
  const bars = Array.from({ length: last - first + 1 }, (_, i) => first + i)
  const base = {
    type: 'choice' as const,
    topic: ex.ask,
    answer: 0,
    read: {
      ask: ex.ask,
      chord,
      texture: 'piece' as const,
      piece: ex.piece,
      noCard: true,
      ...(ex.key && { key: ex.key }),
    },
  }
  const picture = (extra: Partial<Extract<Illustration, { kind: 'score' }>>): Illustration => ({
    kind: 'score',
    piece: ex.piece,
    bars: ex.bars,
    ...(ex.staves && { staves: ex.staves }),
    ...extra,
  })
  const symbols = bars.map((b) => {
    const c = barChord(score, b, ex.above)
    return c ? letterSymbol(c) : '?'
  })
  if (ex.ask === 'pattern') {
    const p = ex.pattern!
    const wrong = shuffled(LOOKALIKES[p], random).slice(0, 2)
    return {
      ...base,
      prompt: PROMPTS.pattern,
      art: picture({ mark: { bar: ex.bar } }),
      options: [PATTERNS[p].label, ...wrong.map((w) => PATTERNS[w].label)],
      explain: `${ex.hint ? `${ex.hint} ` : ''}${PATTERN_HINTS[p]} ${PATTERNS[p].label}: ${PATTERNS[p].text}`,
      read: { ...base.read, pattern: p },
      // The whole bar, whichever beats give its chord.
      solvedSound: excerptSound(excerptEvents(score, { ...ex, beats: undefined })),
    }
  }
  if (ex.ask === 'find') {
    const n = ex.bar - first
    return {
      ...base,
      prompt: `Hangi ölçüde ${readName(chord)} var?`,
      art: picture({
        labels: Object.fromEntries(bars.map((b, i) => [b, `${i + 1}.`])),
        solved: { [ex.bar]: `${n + 1}. ${letterSymbol(chord)}` },
      }),
      options: [n, ...bars.map((_, i) => i).filter((i) => i !== n)].map((i) => `${i + 1}. ölçü`),
      explain: `${ex.hint ? `${ex.hint} ` : ''}Her ölçünün notalarını topla: ${symbols
        .map((x, i) => `${i + 1}. ${x}`)
        .join(', ')}. ${readName(chord)} ${n + 1}. ölçüde.`,
      solvedSound: excerptSound(excerptEvents(score, { ...ex, beats: undefined })),
    }
  }
  if (ex.ask === 'progression') {
    const k = parseKey(ex.key!)
    const p = findProgression(ex.progression!)
    const others = PROGRESSIONS.filter((o) => o.numerals.length === 4 && !!o.minor === !!p.minor && o.id !== p.id)
    const wrong = shuffled(others, random).slice(0, 2)
    return {
      ...base,
      prompt: `${keyText(k)}: bu dört ölçü hangi ilerleme?`,
      art: picture({ solved: Object.fromEntries(bars.map((b, i) => [b, p.numerals[i]])) }),
      options: [p.name, ...wrong.map((w) => w.name)],
      explain: `${ex.hint ? `${ex.hint} ` : ''}Akorlar: ${symbols.join(', ')}. ${keyText(k)}de ${p.numerals.join(', ')}${
        p.nick ? `: ${p.nick}` : ''
      }.`,
      read: { ...base.read, numerals: p.numerals },
      // Each bar's chord in turn.
      solvedSound: bars.flatMap((b) =>
        excerptSound(excerptEvents(score, { ...ex, bar: b, bars: [b, b], beats: undefined })).slice(-1),
      ),
    }
  }
  // The bass held under a pedal point: the same lowest note in every bar; the chords above it, in root position.
  const pedal = noteName(bassAt(score, first))
  const above = bars.map((b) => {
    const c = barChord(score, b, true)
    return c ? letterSymbol({ ...c, inversion: 0 }) : '?'
  })
  const roots = [...new Set(above.flatMap((x) => (x === '?' ? [] : [noteName(parseSymbol(x).root)])))].filter(
    (r) => r !== pedal,
  )
  const fillers = ['Do', 'Re', 'Mi', 'Fa', 'Sol', 'La', 'Si'].filter((r) => r !== pedal && !roots.includes(r))
  const wrong = [...shuffled(roots, random), ...shuffled(fillers, random)].slice(0, 2)
  return {
    ...base,
    prompt: PROMPTS.pedal,
    art: picture({ solved: Object.fromEntries(bars.map((b, i) => [b, above[i]])) }),
    options: [pedal, ...wrong],
    explain: `${ex.hint ? `${ex.hint} ` : ''}Bas her ölçüde aynı nota: ${pedal}. Üstündeki akorlar değişiyor: ${above.join(
      ', ',
    )}. Buna org noktası denir.`,
    read: { ...base.read, traps: { 1: 'bass', 2: 'bass' } },
  }
}

/** The lowest note sounding in a bar. */
function bassAt(score: ParsedScore, bar: number): ScoreNote {
  let low: ScoreNote | null = null
  for (const st of score.staves)
    for (const lane of st.lanes)
      for (const e of lane[bar] ?? [])
        if (e.kind === 'notes') for (const n of e.notes) if (!low || n.midi < low.midi) low = n
  return low!
}

/** A question on an excerpt. The right option comes first. */
export function excerptQuestion(ex: Excerpt, random: () => number): ChoiceQuestion {
  const score = pieceScore(ex.piece)
  if (ex.ask === 'pattern' || ex.ask === 'find' || ex.ask === 'progression' || ex.ask === 'pedal')
    return wholeQuestion(ex, score, random)
  const events = excerptEvents(score, ex)
  const notes = excerptNotes(score, ex)
  const chord = parseSymbol(ex.chord)
  const tones = chordTones(chord.root, chord.quality, 4)
  const names = [...new Set([...notes].sort((a, b) => a.midi - b.midi).map(noteName))]
  // Over a pedal point the held bass is let go: the chord above it is read, its inversion says nothing.
  const held = ex.above ? noteName(bassAt(score, ex.bar)) : null
  const inv = chord.inversion && !held ? `, ${INVERSION_LABELS[chord.inversion].toLowerCase()}` : ''
  let options: string[]
  let traps: Partial<Record<number, Trap>> = {}
  if (ex.ask === 'name') {
    const wrong = wrongChords(chord, 2, random)
    options = [readName(chord), ...wrong.map((w) => readName(w.chord))]
    wrong.forEach((w, i) => w.trap && (traps[i + 1] = w.trap))
  } else if (ex.ask === 'symbol') {
    const right = letterSymbol(chord)
    const tries: [string, Trap][] = [
      // A renkli akor (Beethoven's G♯sus4): what a reader takes it for first.
      ...(isColour(chord.quality) ? colourKin(chord).map((k): [string, Trap] => [letterSymbol(k.chord), k.trap]) : []),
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
  } else if (ex.ask === 'degree') {
    const k = parseKey(ex.key!)
    const numeral = numeralOf(chord, k)
    if (!numeral) throw new Error(`${ex.chord} is not a chord of ${ex.key}`)
    const mode = k.minor ? 'minor' : 'major'
    const list = [...TRIAD_NUMERALS[mode], ...SEVENTH_NUMERALS[mode]].filter(
      (n) => /7/.test(n) === /7/.test(numeral) && n !== 'VII',
    )
    const near = list.filter((n) => Math.abs(degreeOf(n) - degreeOf(numeral)) === 1)
    const rest = list.filter((n) => n !== numeral && !near.includes(n))
    const wrong = [...shuffled(near, random).slice(0, 1), ...shuffled(rest, random)].slice(0, 2)
    options = [numeral, ...wrong]
    traps = Object.fromEntries(wrong.flatMap((w, i) => (near.includes(w) ? [[i + 1, 'degree' as const]] : [])))
  } else {
    const n = names.length
    options = [n, n + 1, n - 1].map(String)
  }
  const degree =
    ex.ask === 'degree' ? ` ${keyText(parseKey(ex.key!))}de ${options[0]}: ${DEGREE_NAMES[degreeOf(options[0])]}.` : ''
  const said =
    ex.ask === 'count'
      ? `${names.length} farklı nota: ${names.join(', ')}.`
      : `${held ? `Bastaki ${held} tutuluyor (org noktası): onu bırak, üstündekileri topla: ` : 'Notaları topla: '}${names.join(
          ', ',
        )}. ${readName(chord)}${inv} (${letterSymbol(shownChord(ex))}).${degree}`
  return {
    type: 'choice',
    topic: ex.ask,
    prompt:
      ex.ask === 'degree'
        ? `${keyText(parseKey(ex.key!))}: ${PROMPTS.degree.toLowerCase()}`
        : held && ex.ask === 'name'
          ? 'Org noktasının üstünde: renkli notalar hangi akoru çalıyor?'
          : PROMPTS[ex.ask],
    art: excerptArt(score, ex),
    options,
    answer: 0,
    explain: ex.hint ? `${ex.hint} ${said}` : said,
    read: {
      ask: ex.ask,
      chord,
      texture: 'piece',
      notes,
      piece: ex.piece,
      noCard: true,
      traps,
      ...(ex.key && { key: ex.key }),
    },
    solvedSound: excerptSound(events),
  }
}
