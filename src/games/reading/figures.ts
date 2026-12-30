// Questions on accompaniments written by rule (patterns.ts): which pattern
// the left hand plays, the chord of a bar (past a tune's passing notes), the
// degree of a chord in its key, the key a signature and a cadence give, the
// named progression four bars make, how a phrase ends, the chord of an empty
// bar, the bar that holds a chord, the bass held under a pedal point. A new
// example in another key each time. The right option comes first; every
// question keeps what it reads, so the tests check each answer against the
// notes written. Pure: the randomness is passed in.

import { chordTones } from '../../music/chords'
import { LETTER_SEMITONES, pitchClass } from '../../music/notes'
import { parseTonic, scaleOctave } from '../../music/scales'
import { parseScore, type ParsedScore, type ScoreEvent, type ScoreNote } from '../etudes/score'
import type { ChoiceQuestion, Illustration } from '../theory/quiz'
import { excerptSound } from './excerpts'
import {
  CADENCE_PHRASES,
  type Cadence,
  CADENCES,
  cadenceOf,
  chordsOf,
  DEGREE_NAMES,
  degreeOf,
  findProgression,
  type HarmonyKey,
  keyCode,
  keyText,
  MAJOR_KEYS,
  MINOR_KEYS,
  numeralChord,
  parseKey,
  type Progression,
  relativeKey,
  SEVENTH_NUMERALS,
  signature,
  signatureText,
  TRIAD_NUMERALS,
} from './harmony'
import type { ReadMeta, Trap } from './meta'
import {
  type Figure,
  LEFT_HAND_PATTERNS,
  LOOKALIKES,
  PATTERN_HINTS,
  PATTERNS,
  type PatternId,
  writeFigure,
} from './patterns'
import { wrongChords } from './questions'
import { letterSymbol, noteName, readName } from './read'
import type { FigureAsk, FigureStep } from './spec'

const shuffle = <T>(items: T[], random: () => number): T[] => {
  const out = [...items]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

/** Items in turn, from a shuffled order that is shuffled again each time round. */
function cycle<T>(items: T[], random: () => number): () => T {
  let order: T[] = []
  return () => {
    if (!order.length) order = shuffle(items, random)
    return order.shift()!
  }
}

// ---- What the reader sees and hears ------------------------------------------------------------

/** The notes of some staves in a bar, in time order. */
function barEvents(score: ParsedScore, bar: number, staves: number[]): ScoreEvent[] {
  return staves
    .flatMap((s) => score.staves[s].lanes.flatMap((l) => (l[bar] ?? []).filter((e) => e.kind === 'notes')))
    .sort((a, b) => a.beat - b.beat)
}

const notesOf = (events: ScoreEvent[]): ScoreNote[] => events.flatMap((e) => e.notes)
const distinctNames = (notes: ScoreNote[]) => [...new Set([...notes].sort((a, b) => a.midi - b.midi).map(noteName))]

function art(fig: Figure, extra: Partial<Extract<Illustration, { kind: 'score' }>> = {}): Illustration {
  return {
    kind: 'score',
    piece: fig.source.id,
    source: fig.source,
    bars: [0, fig.source.bars - 1],
    staves: fig.staves,
    ...extra,
  }
}

/** The staves whose notes make a bar's chord: the left hand under a tune, the right hand over a pedal. */
const chordStaves = (fig: Figure): number[] =>
  fig.pattern === 'pedal' ? [0] : LEFT_HAND_PATTERNS.includes(fig.pattern) ? [1] : [0, 1]

const meta = (fig: Figure, ask: FigureAsk, extra: Partial<ReadMeta> = {}): ReadMeta => ({
  ask,
  texture: 'pattern',
  pattern: fig.pattern,
  key: keyCode(fig.key),
  noCard: true,
  ...extra,
})

/** The whole figure as it sounds: each bar's notes, then its chord. */
function figureSound(score: ParsedScore, bars: number[], staves: number[]) {
  return bars.flatMap((b) => excerptSound(barEvents(score, b, staves)))
}

// ---- Patterns -------------------------------------------------------------------------------

function patternQuestion(fig: Figure, s: FigureStep, random: () => number): ChoiceQuestion {
  const score = parseScore(fig.source)
  const right = fig.pattern
  const count = s.options ?? 3
  const pool = (s.choices ?? [...new Set([...s.patterns, ...LOOKALIKES[right]])]).filter((p) => p !== right)
  const first = shuffle(
    pool.filter((p) => LOOKALIKES[right].includes(p)),
    random,
  )
  const rest = shuffle(
    pool.filter((p) => !LOOKALIKES[right].includes(p)),
    random,
  )
  const wrong = [...first.slice(0, 1), ...rest, ...first.slice(1)].slice(0, count - 1)
  const names = fig.chords.map((c) => letterSymbol(c)).join(', ')
  return {
    type: 'choice',
    topic: 'pattern',
    prompt: fig.staves.length === 1 ? 'Sol el hangi eşlik kalıbını çalıyor?' : 'Bu eşlik hangi kalıp?',
    art: art(fig, { solved: Object.fromEntries(fig.chords.map((c, i) => [i, letterSymbol(c)])) }),
    options: [PATTERNS[right].label, ...wrong.map((p) => PATTERNS[p].label)],
    answer: 0,
    explain: `${PATTERN_HINTS[right]} ${PATTERNS[right].label}: ${PATTERNS[right].text} Akorlar: ${names}.`,
    read: meta(fig, 'pattern'),
    solvedSound: figureSound(score, [0], [0, 1]),
  }
}

// ---- The chord of a bar ------------------------------------------------------------------------

function nameQuestion(fig: Figure, bar: number, random: () => number, options = 3): ChoiceQuestion {
  const score = parseScore(fig.source)
  const chord = fig.chords[bar]
  const staves = chordStaves(fig)
  const tune = fig.staves.length === 2 && LEFT_HAND_PATTERNS.includes(fig.pattern)
  const events = barEvents(score, bar, staves)
  const notes = notesOf(events)
  const wrong = wrongChords(chord, options - 1, random)
  const traps: Partial<Record<number, Trap>> = {}
  wrong.forEach((w, i) => w.trap && (traps[i + 1] = w.trap))
  // The tune's notes outside the chord: the passing notes looked past.
  const pcs = chordTones(chord.root, chord.quality, 4).map((t) => pitchClass(LETTER_SEMITONES[t.letter] + t.acc))
  const passing = tune
    ? [
        ...new Set(
          notesOf(barEvents(score, bar, [0]))
            .filter((n) => !pcs.includes(pitchClass(n.midi)))
            .map(noteName),
        ),
      ]
    : []
  const where =
    fig.pattern === 'pedal'
      ? 'Bastaki tutulan notayı bırak, sağ elin notalarını topla'
      : tune
        ? 'Sol elin notalarını topla'
        : 'Ölçünün notalarını topla'
  const name = { ...chord, inversion: 0 as const }
  return {
    type: 'choice',
    topic: 'name',
    prompt:
      fig.pattern === 'pedal'
        ? 'Org noktasının üstünde, renkli ölçüde hangi akor var?'
        : tune
          ? 'Ezgiye rağmen: renkli ölçünün akoru hangisi?'
          : 'Renkli ölçünün akoru hangisi?',
    art: art(fig, {
      mark: { bar, ...(staves.length === 1 && { staves }) },
      answer: letterSymbol(name),
    }),
    options: [readName(chord), ...wrong.map((w) => readName(w.chord))],
    answer: 0,
    explain: `${where}: ${distinctNames(notes).join(', ')}. ${readName(chord)}.${
      passing.length ? ` Ezgideki ${passing.join(', ')} akorda yok: geçip giden notalar.` : ''
    }`,
    read: meta(fig, 'name', { chord: name, notes, traps }),
    solvedSound: excerptSound(events),
  }
}

// ---- Degrees and keys ------------------------------------------------------------------------------

/** "Sol (I), La (ii), Si (iii)…": the key's degrees with their numerals. */
function degreeList(k: HarmonyKey, sevenths: boolean): string {
  const scale = scaleOctave(parseTonic(k.tonic), k.minor ? 'harmonic' : 'major', 4).slice(0, 7)
  const numerals = sevenths
    ? k.minor
      ? ['i', 'iiø7', 'III', 'iv7', 'V7', 'VImaj7', 'vii°7']
      : SEVENTH_NUMERALS.major
    : k.minor
      ? ['i', 'ii°', 'III', 'iv', 'V', 'VI', 'vii°']
      : TRIAD_NUMERALS.major
  return scale.map((n, i) => `${noteName(n)} (${numerals[i]})`).join(', ')
}

function degreeQuestion(fig: Figure, numeral: string, s: FigureStep, random: () => number): ChoiceQuestion {
  const score = parseScore(fig.source)
  const k = fig.key
  const mode = k.minor ? 'minor' : 'major'
  const list = s.sevenths ? SEVENTH_NUMERALS[mode] : TRIAD_NUMERALS[mode].filter((n) => n !== 'VII')
  const i = list.indexOf(numeral)
  const neighbours = [list[i - 1], list[i + 1]].filter(Boolean)
  const others = shuffle(
    list.filter((n) => n !== numeral && !neighbours.includes(n)),
    random,
  )
  const count = s.options ?? 3
  const wrong = [...shuffle(neighbours, random).slice(0, count >= 4 ? 2 : 1), ...others].slice(0, count - 1)
  const traps: Partial<Record<number, Trap>> = {}
  wrong.forEach((w, j) => neighbours.includes(w) && (traps[j + 1] = 'degree'))
  const chord = fig.chords[0]
  const events = barEvents(score, 0, [0, 1])
  return {
    type: 'choice',
    topic: 'degree',
    prompt: `${keyText(k)}: bu akor kaçıncı derece?`,
    art: art(fig, { answer: `${letterSymbol(chord)} = ${numeral}`, mark: { bar: 0 } }),
    options: [numeral, ...wrong],
    answer: 0,
    explain: `${keyText(k)}nün basamakları: ${degreeList(k, !!s.sevenths)}. Bu akor ${readName(chord)}: ${numeral}, ${
      DEGREE_NAMES[degreeOf(numeral)]
    }.`,
    read: meta(fig, 'degree', { chord, notes: notesOf(events), traps }),
    solvedSound: excerptSound(events),
  }
}

/** A key with one accidental more or less, in the same mode: a reader who miscounts the signature. */
function neighbourKey(k: HarmonyKey, random: () => number): HarmonyKey {
  const keys = k.minor ? MINOR_KEYS : MAJOR_KEYS
  const n = signature(k)
  const near = keys.filter((t) => Math.abs(signature({ tonic: t, minor: k.minor }) - n) === 1)
  return { tonic: near[Math.floor(random() * near.length)] ?? keys[0], minor: k.minor }
}

function keyQuestion(fig: Figure, numerals: string[], random: () => number): ChoiceQuestion {
  const score = parseScore(fig.source)
  const k = fig.key
  const relative = relativeKey(k)
  const near = neighbourKey(k, random)
  const n = signature(k)
  const [major, minor] = k.minor ? [relative, k] : [k, relative]
  const last = fig.chords[fig.chords.length - 1]
  const raised = k.minor
    ? ` Minörde dominant majördür: ${noteName(numeralChord(k, 'V').root)} Majörün ${noteName(
        chordTones(numeralChord(k, 'V').root, 'major', 4)[1],
      )} notası (yükselen 7. basamak) bunu gösterir.`
    : ''
  return {
    type: 'choice',
    topic: 'key',
    prompt: 'Bu örnek hangi tonda?',
    art: art(fig, { solved: numeralLabels(numerals) }),
    options: [keyText(k), keyText(relative), keyText(near)],
    answer: 0,
    explain: `Donanım: ${signatureText(n)}. Bu donanım ${keyText(major)} ya da ${keyText(minor)} olur. Son akor ${readName(
      last,
    )}: ${keyText(k)}.${raised}`,
    read: meta(fig, 'key', { chord: last, numerals, traps: { 1: 'relative' } }),
    solvedSound: figureSound(score, [fig.chords.length - 2, fig.chords.length - 1], [0, 1]),
  }
}

// ---- Progressions, cadences, the missing link, the bar that holds a chord -----------------------------

const numeralLabels = (numerals: string[]) => Object.fromEntries(numerals.map((n, i) => [i, n]))

function progressionQuestion(fig: Figure, p: Progression, others: Progression[], random: () => number): ChoiceQuestion {
  const score = parseScore(fig.source)
  const wrong = shuffle(others, random).slice(0, 2)
  const names = fig.chords.map((c) => letterSymbol(c)).join(', ')
  return {
    type: 'choice',
    topic: 'progression',
    prompt: `${keyText(fig.key)}: bu dört ölçü hangi ilerleme?`,
    art: art(fig, { solved: numeralLabels(p.numerals) }),
    options: [p.name, ...wrong.map((w) => w.name)],
    answer: 0,
    explain: `Akorlar: ${names}. ${keyText(fig.key)}de ${p.numerals.join(', ')}${p.nick ? `: ${p.nick}` : ''}. ${p.where}`,
    read: meta(fig, 'progression', { chord: fig.chords[0], numerals: p.numerals }),
    solvedSound: figureSound(score, [0, 1, 2, 3], chordStaves(fig)),
  }
}

function cadenceQuestion(fig: Figure, numerals: string[], cadence: Cadence): ChoiceQuestion {
  const score = parseScore(fig.source)
  const [a, b] = fig.chords.slice(-2)
  const order: Cadence[] = ['authentic', 'half', 'plagal', 'deceptive']
  return {
    type: 'choice',
    topic: 'cadence',
    prompt: `${keyText(fig.key)}: bu cümle nasıl bitiyor?`,
    art: art(fig, { solved: numeralLabels(numerals) }),
    options: [CADENCES[cadence].label, ...order.filter((c) => c !== cadence).map((c) => CADENCES[c].label)],
    answer: 0,
    explain: `Son iki akor: ${letterSymbol(a)} → ${letterSymbol(b)} (${numerals.slice(-2).join(' → ')}). ${
      CADENCES[cadence].label
    }: ${CADENCES[cadence].text}`,
    read: meta(fig, 'cadence', { chord: b, numerals }),
    solvedSound: figureSound(score, [2, 3], chordStaves(fig)),
  }
}

function missingQuestion(
  fig: Figure,
  title: string,
  numerals: string[],
  hidden: number,
  family: string[],
  random: () => number,
): ChoiceQuestion {
  const k = fig.key
  const right = fig.chords[hidden]
  const mode = k.minor ? 'minor' : 'major'
  const seventh = chordTones(right.root, right.quality, 4).length === 4
  const own = (seventh ? SEVENTH_NUMERALS : TRIAD_NUMERALS)[mode].filter((n) => n !== 'VII' || numerals.includes('VII'))
  const i = degreeOf(numerals[hidden])
  const blues = family.every((n) => /^[IV]+7$/.test(n))
  // A degree off by one first (the miscounted one), then the progression's other chords, then the key's.
  const neighbour = blues
    ? []
    : shuffle(
        own.filter((n) => Math.abs(degreeOf(n) - i) === 1),
        random,
      ).slice(0, 1)
  const rest = [...new Set([...shuffle(family, random), ...shuffle(own, random)])].filter(
    (n) => degreeOf(n) !== i && !neighbour.includes(n),
  )
  const wrong = [...neighbour, ...rest].slice(0, 2)
  const labels = { [hidden]: '?' }
  return {
    type: 'choice',
    topic: 'missing',
    prompt: `${title}, ${keyText(k)}: boş ölçüye hangi akor gelir?`,
    art: art(fig, { labels, solved: { [hidden]: letterSymbol(right) } }),
    options: [readName(right), ...wrong.map((n) => readName(numeralChord(k, n)))],
    answer: 0,
    explain: `Boş ölçü ilerlemenin ${hidden + 1}. akoru: ${numerals[hidden]}. ${keyText(k)}de ${numerals[hidden]} = ${readName(
      right,
    )} (${letterSymbol(right)}).`,
    read: meta(fig, 'missing', {
      chord: right,
      numerals,
      traps: Object.fromEntries(wrong.flatMap((n, j) => (Math.abs(degreeOf(n) - i) === 1 ? [[j + 1, 'degree']] : []))),
    }),
  }
}

function findQuestion(fig: Figure, target: number, numerals: string[]): ChoiceQuestion {
  const score = parseScore(fig.source)
  const chord = fig.chords[target]
  const bars = fig.chords.map((_, i) => i)
  return {
    type: 'choice',
    topic: 'find',
    prompt: `Hangi ölçüde ${readName(chord)} var?`,
    art: art(fig, {
      labels: Object.fromEntries(bars.map((i) => [i, `${i + 1}.`])),
      solved: Object.fromEntries(fig.chords.map((c, i) => [i, `${i + 1}. ${letterSymbol(c)}`])),
    }),
    options: [target, ...bars.filter((b) => b !== target)].map((b) => `${b + 1}. ölçü`),
    answer: 0,
    explain: `Ölçülerin akorları: ${fig.chords.map((c, i) => `${i + 1}. ${letterSymbol(c)}`).join(', ')}. ${readName(
      chord,
    )} ${target + 1}. ölçüde.`,
    read: meta(fig, 'find', { chord, numerals }),
    solvedSound: excerptSound(barEvents(score, target, chordStaves(fig))),
  }
}

function pedalQuestion(fig: Figure, random: () => number): ChoiceQuestion {
  const pedal = fig.pedal!
  const right = noteName(pedal)
  const roots = [...new Set(fig.chords.map((c) => noteName(c.root)).filter((n) => n !== right))]
  const wrong = shuffle(roots, random).slice(0, 2)
  const score = parseScore(fig.source)
  return {
    type: 'choice',
    topic: 'pedal',
    prompt: 'Bastaki tutulan nota hangisi?',
    art: art(fig, { solved: Object.fromEntries(fig.chords.map((c, i) => [i, letterSymbol(c)])) }),
    options: [right, ...wrong],
    answer: 0,
    explain: `Sol el dört ölçü boyunca aynı ${right} notasını tutuyor (bağ çizgileri): org noktası. Üstünde akorlar değişiyor: ${fig.chords
      .map((c) => letterSymbol(c))
      .join(', ')}.`,
    read: meta(fig, 'pedal', { traps: { 1: 'bass', 2: 'bass' } }),
    solvedSound: figureSound(score, [0, 1], [0, 1]),
  }
}

// ---- The step ------------------------------------------------------------------------------------------

/** Progressions a pattern can be written over, by mode. */
const PATTERN_PROGRESSIONS = {
  major: [
    ['I', 'IV', 'V', 'I'],
    ['I', 'vi', 'IV', 'V'],
    ['I', 'V', 'vi', 'IV'],
    ['I', 'ii', 'V', 'I'],
  ],
  minor: [
    ['i', 'iv', 'V', 'i'],
    ['i', 'VI', 'iv', 'V'],
    ['i', 'VII', 'VI', 'V'],
  ],
}
const PEDAL_PROGRESSIONS = {
  major: [
    ['I', 'IV', 'V7', 'I'],
    ['I', 'ii', 'V7', 'I'],
  ],
  minor: [
    ['i', 'iv', 'V7', 'i'],
    ['i', 'iv', 'vii°7', 'i'],
  ],
}
const DEFAULT_PROGRESSIONS = {
  major: ['basic', 'pop', 'fifties', 'classic'],
  minor: ['andalusian', 'minor', 'minor-pop'],
}

/** The four bars a progression question shows: Pachelbel's half, a row of the blues. */
function fourBars(p: Progression, random: () => number): { numerals: string[]; title: string } {
  if (p.numerals.length === 4) return { numerals: p.numerals, title: p.nick ?? p.name }
  const rows = p.numerals.length / 4
  const r = Math.floor(random() * rows)
  const numerals = p.numerals.slice(r * 4, r * 4 + 4)
  const part = p.id === 'blues' ? `${r * 4 + 1}–${r * 4 + 4}. ölçüleri` : r === 0 ? 'ilk dört akoru' : 'son dört akoru'
  return { numerals, title: `${p.nick ?? p.name}: ${part}` }
}

/** The questions of a figure step, each on a new example. */
export function figureQuestions(s: FigureStep, random: () => number): ChoiceQuestion[] {
  const patterns = cycle(s.patterns, random)
  const keys = s.keys.map(parseKey)
  const keyCycles = {
    major: cycle(
      keys.filter((k) => !k.minor),
      random,
    ),
    minor: cycle(
      keys.filter((k) => k.minor),
      random,
    ),
    any: cycle(keys, random),
  }
  /** A key of the mode wanted: one of the step's, else the relative key of one. */
  const keyFor = (minor?: boolean): HarmonyKey => {
    if (minor === undefined) return keyCycles.any()
    const has = keys.some((k) => k.minor === minor)
    if (has) return keyCycles[minor ? 'minor' : 'major']()
    return relativeKey(keyCycles.any())
  }
  const progs = s.progressions?.map(findProgression)
  const progCycle = progs ? cycle(progs, random) : null
  const cadences = cycle<Cadence>(['authentic', 'half', 'plagal', 'deceptive'], random)
  const degreeCycles = new Map<string, () => string>()
  const last = { name: '' }
  const out: ChoiceQuestion[] = []
  for (let n = 0; n < s.count; n++) {
    const ask = s.ask[n % s.ask.length]
    const melody = s.melody === 'some' ? n % 2 === 1 : !!s.melody
    // Alberti, broken and open chords are written with triads only: sevenths go to um-pa (or blocks).
    const write = (k: HarmonyKey, numerals: string[], wanted: PatternId, hidden?: number[]) => {
      const sevenths = numerals.some((x) => /7/.test(x))
      const pattern = sevenths && TRIADS_ONLY.includes(wanted) ? (numerals.length === 1 ? 'block' : 'umpa') : wanted
      return writeFigure({ key: k, chords: chordsOf(k, numerals), pattern, melody, hidden }, random)
    }
    // Over a pedal point the dominant comes as a triad until the sevenths are taught.
    const rowsFor = (pattern: PatternId, k: HarmonyKey) =>
      pattern === 'pedal'
        ? PEDAL_PROGRESSIONS[k.minor ? 'minor' : 'major'].map((r) =>
            s.sevenths ? r : r.map((n) => (n === 'V7' ? 'V' : n === 'vii°7' ? 'vii°' : n)),
          )
        : PATTERN_PROGRESSIONS[k.minor ? 'minor' : 'major']
    if (ask === 'pattern') {
      const k = keyFor()
      const pattern = patterns()
      const rows = rowsFor(pattern, k)
      const numerals = rows[Math.floor(random() * rows.length)]
      out.push(patternQuestion(write(k, pattern === 'pedal' ? numerals : numerals.slice(0, 2), pattern), s, random))
    } else if (ask === 'name' || ask === 'pedal') {
      const pattern = ask === 'pedal' ? 'pedal' : patterns()
      // The chord asked is not the one asked just before (drawn again a few times).
      let k = keyFor()
      let numerals: string[] = []
      let bar = 0
      for (let tries = 0; tries < 5; tries++) {
        if (tries) k = keyFor()
        const rows = rowsFor(pattern, k)
        numerals = rows[Math.floor(random() * rows.length)]
        bar = 1 + Math.floor(random() * 3)
        if (ask === 'pedal' || letterSymbol(numeralChord(k, numerals[bar])) !== last.name) break
      }
      const fig = write(k, numerals, pattern)
      if (ask === 'pedal') out.push(pedalQuestion(fig, random))
      else {
        last.name = letterSymbol(fig.chords[bar])
        out.push(nameQuestion(fig, bar, random))
      }
    } else if (ask === 'degree') {
      // A new chord each time: Sol as V of Do, then as I of Sol, would be the same picture.
      let k = keyFor()
      let numeral = ''
      for (let tries = 0; tries < 5; tries++) {
        if (tries) k = keyFor()
        const mode = k.minor ? 'minor' : 'major'
        const list = s.sevenths ? SEVENTH_NUMERALS[mode] : TRIAD_NUMERALS[mode].filter((x) => x !== 'VII')
        const id = `${mode}${s.sevenths ? 7 : 3}`
        if (!degreeCycles.has(id)) degreeCycles.set(id, cycle(list, random))
        numeral = degreeCycles.get(id)!()
        if (letterSymbol(numeralChord(k, numeral)) !== last.name) break
      }
      last.name = letterSymbol(numeralChord(k, numeral))
      out.push(degreeQuestion(write(k, [numeral], patterns()), numeral, s, random))
    } else if (ask === 'key') {
      const k = keyFor()
      const phrases = CADENCE_PHRASES.authentic[k.minor ? 'minor' : 'major']
      const numerals = phrases[Math.floor(random() * phrases.length)]
      out.push(keyQuestion(write(k, numerals, patterns()), numerals, random))
    } else if (ask === 'cadence') {
      const k = keyFor()
      const cadence = cadences()
      const phrases = CADENCE_PHRASES[cadence][k.minor ? 'minor' : 'major']
      const numerals = phrases[Math.floor(random() * phrases.length)]
      if (cadenceOf(numerals) !== cadence) throw new Error(`Phrase ${numerals.join(' ')} is no ${cadence} cadence`)
      out.push(cadenceQuestion(write(k, numerals, patterns()), numerals, cadence))
    } else if (ask === 'progression' || ask === 'missing' || ask === 'find') {
      const minorWanted = keys.every((k) => k.minor) ? true : keys.every((k) => !k.minor) ? false : undefined
      const fallback = () =>
        findProgression(pickFrom(DEFAULT_PROGRESSIONS[(minorWanted ?? random() < 0.3) ? 'minor' : 'major'], random))
      // A progression question names four bars (Pachelbel and the blues come as missing links only); a find
      // question needs a chord that comes once.
      const fits = (x: { p: Progression; numerals: string[] }) =>
        ask === 'progression'
          ? x.p.numerals.length === 4
          : ask === 'find'
            ? x.numerals.some((n) => x.numerals.filter((m) => m === n).length === 1)
            : true
      const draw = () => {
        const p = progCycle?.() ?? fallback()
        return { p, ...fourBars(p, random) }
      }
      let drawn = draw()
      for (let tries = 0; !fits(drawn) && tries < 8; tries++) drawn = draw()
      if (!fits(drawn)) {
        const p = fallback()
        drawn = { p, ...fourBars(p, random) }
      }
      const { p, numerals, title } = drawn
      const k = keyFor(!!p.minor)
      const pattern = patterns()
      if (ask === 'progression') {
        const same = PROGRESSIONS_OF(!!p.minor).filter((o) => o.id !== p.id)
        out.push(progressionQuestion(write(k, numerals, pattern), p, same, random))
      } else if (ask === 'missing') {
        const hidden = Math.floor(random() * 4)
        out.push(missingQuestion(write(k, numerals, pattern, [hidden]), title, numerals, hidden, p.numerals, random))
      } else {
        const once = numerals.map((_, i) => i).filter((i) => numerals.filter((x) => x === numerals[i]).length === 1)
        const target = pickFrom(once.length ? once : [0], random)
        out.push(findQuestion(write(k, numerals, pattern), target, numerals))
      }
    }
  }
  return out
}

const pickFrom = <T>(items: T[], random: () => number): T => items[Math.floor(random() * items.length)]

const TRIADS_ONLY: PatternId[] = ['alberti', 'broken', 'open']

/** The four-bar progressions of a mode: the options of a progression question. */
const PROGRESSIONS_OF = (minor: boolean): Progression[] =>
  (minor ? DEFAULT_PROGRESSIONS.minor : [...DEFAULT_PROGRESSIONS.major, 'two-five-one', 'circle']).map(findProgression)

/** The questions Akor Postası asks of its own figures (one bar, one chord; or four bars of a progression). */
export {
  degreeQuestion as figureDegreeQuestion,
  nameQuestion as figureNameQuestion,
  progressionQuestion as figureProgressionQuestion,
  PROGRESSIONS_OF,
  TRIADS_ONLY,
}

/** The notes a figure's bar is read from (the tests check each chord against them). */
export const figureChordNotes = (fig: Figure, bar: number): ScoreNote[] =>
  notesOf(barEvents(parseScore(fig.source), bar, chordStaves(fig)))
