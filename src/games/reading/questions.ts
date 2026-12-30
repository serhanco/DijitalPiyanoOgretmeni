// The questions of the Akor Okuma Atölyesi, built from a chord's voicing:
// its name, root, inversion, colour, symbol, the gap of an inversion, the
// part a note plays, the shape on the staff, the picture of a named chord,
// the lowest note and an arpeggio's direction. The right option comes first
// (the screen shuffles them); every wrong one is a mistake readers make:
// the same root in the other colour, a chord sharing two notes, the name the
// lowest note would give. Each question keeps what it reads (`read`), so
// the tests can check every answer against the notes drawn. Pure.

import type { SoundPart } from '../../audio/earSound'
import {
  chordTones,
  type ChordQuality,
  INVERSION_LABELS,
  type Inversion,
  PLAYED_QUALITIES,
  toneSteps,
  toneWords,
  TRIAD_OF,
} from '../../music/chords'
import { colourHow, colourKin, isColour } from './colour'
import { diatonicIndex, LETTER_SEMITONES, LETTERS, parseNote, pitchClass } from '../../music/notes'
import { parseTonic, type SpelledNote } from '../../music/scales'
import type { ChoiceQuestion, ChordArtItem, Illustration, KeyQuestion, Question } from '../theory/quiz'
import type { Ask, ReadMeta, Trap } from './meta'
import { bassTone, letterSymbol, noteName, type ReadChord, readName } from './read'
import { type ArtNote, SHAPE_LABELS, stacked, type Voicing } from './voicing'

/** Topic labels of the questions, by what they ask. */
export const ASK_LABELS: Record<Ask, string> = {
  name: 'Akorun adı',
  root: 'Kökü bulmak',
  inversion: 'Çevrimi bulmak',
  quality: 'Akorun rengi ve türü',
  symbol: 'Akor sembolleri',
  gap: 'Boşluk kuralı',
  parts: 'Kök, üçlü, beşli',
  shape: 'Akorun şekli',
  picture: 'Resimden akor seçmek',
  bass: 'En alttaki nota',
  direction: 'Arpejin yönü',
  count: 'Notaları saymak',
  pattern: 'Eşlik kalıbını tanımak',
  degree: 'Derece (I, IV, V…)',
  key: 'Donanım ve ton',
  progression: 'Akor ilerlemesi',
  cadence: 'Kadans',
  missing: 'Eksik halka',
  find: 'Eserde bulmak',
  pedal: 'Org noktası',
}

const QUALITY_WORDS: Partial<Record<ChordQuality, string>> = { major: 'Majör', minor: 'Minör', dim: 'Eksik' }

/** A chord's kind as the "rengi ne?" questions name it. */
export const KIND_WORDS: Record<ChordQuality, string> = {
  major: 'Majör',
  minor: 'Minör',
  dim: 'Eksik',
  dom7: 'Dominant 7',
  maj7: 'Majör 7',
  min7: 'Minör 7',
  dim7: 'Eksik 7',
  hdim7: 'Yarım Eksik 7',
  aug: 'Artık',
  sus2: 'sus2',
  sus4: 'sus4',
  maj6: 'Altılı (6)',
  min6: 'Minör 6',
  add9: 'add9',
  dom9: 'Dokuzlu (9)',
  maj9: 'Majör 9',
  min9: 'Minör 9',
  power: 'Güç akoru (5)',
}

const pc = (n: Pick<SpelledNote, 'letter' | 'acc'>) => pitchClass(LETTER_SEMITONES[n.letter] + n.acc)
const tonePcs = (c: ReadChord) => chordTones(c.root, c.quality, 4).map(pc)
const names = (notes: SpelledNote[]) => notes.map(noteName).join('-')
const shuffleWith = <T>(items: T[], random: () => number): T[] => {
  const out = [...items]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

/** Roots as they are usually written: majors with flats (Re♭, La♭), minors with sharps (Do♯, Sol♯). */
const ROOT_SPELLING: Record<'major' | 'minor' | 'dim', string[]> = {
  major: ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'],
  minor: ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'G#', 'A', 'Bb', 'B'],
  dim: ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'],
}
const triadOn = (rootPc: number, quality: 'major' | 'minor' | 'dim'): ReadChord => ({
  root: parseTonic(ROOT_SPELLING[quality][rootPc]),
  quality,
  inversion: 0,
})

/** The other colour: major ↔ minor, a diminished triad against the minor one, sevenths among themselves. */
export function otherColour(c: ReadChord): ReadChord {
  const flip: Record<ChordQuality, ChordQuality> = {
    major: 'minor',
    minor: 'major',
    dim: 'minor',
    dom7: 'maj7',
    maj7: 'dom7',
    min7: 'dom7',
    dim7: 'hdim7',
    hdim7: 'dim7',
    // Renkli akorlar: the neighbour a reader mistakes it for.
    aug: 'major',
    sus2: 'sus4',
    sus4: 'sus2',
    maj6: 'min6',
    min6: 'maj6',
    add9: 'dom9',
    dom9: 'maj9',
    maj9: 'dom9',
    min9: 'dom9',
    power: 'major',
  }
  return { ...c, quality: flip[c.quality] }
}

/** The name a reader says who takes the lowest note for the root: Mi-Sol-Do read as "Mi Minör". */
export function bassAsRoot(c: ReadChord): ReadChord {
  const bass = bassTone(c)
  const tones = chordTones(c.root, c.quality, 4)
  const third = tones.find((t) => (LETTERS.indexOf(t.letter) - LETTERS.indexOf(bass.letter) + 7) % 7 === 2)
  const semis = third ? (pc(third) - pc(bass) + 12) % 12 : 4
  return { root: bass, quality: semis === 3 ? 'minor' : 'major', inversion: 0 }
}

/** Major and minor triads sharing exactly two notes with `c` (Do Majör: Mi Minör, La Minör). */
export function sharingTwo(c: ReadChord): ReadChord[] {
  const mine = tonePcs(c)
  const out: ReadChord[] = []
  for (let r = 0; r < 12; r++)
    for (const q of ['major', 'minor'] as const) {
      const other = triadOn(r, q)
      if (tonePcs(other).filter((p) => mine.includes(p)).length === 2) out.push(other)
    }
  return out
}

/** Chords to fill the options with when the rules give too few. */
const COMMON = ['C', 'F', 'G', 'Am', 'Dm', 'Em', 'D', 'A', 'E', 'Bb', 'Cm', 'Gm', 'Fm', 'Bm']
const commonChord = (s: string): ReadChord => {
  const minor = s.endsWith('m')
  return { root: parseTonic(minor ? s.slice(0, -1) : s), quality: minor ? 'minor' : 'major', inversion: 0 }
}

/** The same kind of chord a letter up or down: what a reader says who is off by one line or space. */
export function neighbourChord(c: ReadChord, step: 1 | -1): ReadChord {
  const letter = LETTERS[(LETTERS.indexOf(c.root.letter) + step + 7) % 7]
  return { root: { letter, acc: 0 }, quality: c.quality, inversion: 0 }
}

/**
 * How the wrong options are picked: `colour` the readers' classic mistakes (the lowest note taken for the
 * root, the other colour, a chord sharing two notes); `root` other roots in the same colour, a letter off
 * first, for lessons that have not met the colours yet.
 */
export type Distract = 'colour' | 'root' | 'renkli'

/**
 * Look-alikes split into the kinds a learner has met (the triads and sevenths, the lesson's own) and the
 * renkli ones still to come: Lam9 is no option before the ninths are taught.
 */
function byKnown<T extends { chord: ReadChord }>(kin: T[], pool: ReadChord[]): [T[], T[]] {
  const known = new Set<ChordQuality>([...PLAYED_QUALITIES, ...pool.map((p) => p.quality)])
  return [kin.filter((k) => known.has(k.chord.quality)), kin.filter((k) => !known.has(k.chord.quality))]
}

/** Wrong chords for a chord, the most tempting first, each with its trap. */
export function wrongChords(
  c: ReadChord,
  count: number,
  random: () => number,
  mode: Distract = 'colour',
  pool: ReadChord[] = [],
): { chord: ReadChord; trap?: Trap }[] {
  const out: { chord: ReadChord; trap?: Trap }[] = []
  const add = (chord: ReadChord, trap?: Trap) => {
    const name = readName(chord)
    if (name === readName(c) || out.some((o) => readName(o.chord) === name)) return
    out.push({ chord, trap })
  }
  if (mode === 'root') {
    for (const step of shuffleWith([1, -1] as const, random)) add(neighbourChord(c, step), 'neighbour')
    // One neighbour and then the lesson's own chords: the options stay among names the learner knows.
    out.splice(1)
    for (const p of shuffleWith(pool, random)) if (p.quality === c.quality) add({ ...p, inversion: 0 })
    for (const s of shuffleWith(COMMON, random)) if (commonChord(s).quality === c.quality) add(commonChord(s))
    return out.slice(0, count)
  }
  // Renkli akorlar: what a reader takes the chord for (a lesson of them asks the plain triads that way too).
  if (mode === 'renkli' || isColour(c.quality)) {
    const [known, later] = byKnown(colourKin(c), pool)
    for (const k of known) add(k.chord, k.trap)
    for (const p of shuffleWith(pool, random)) add({ ...p, inversion: 0 })
    for (const k of later) add(k.chord, k.trap)
    for (const s of shuffleWith(COMMON, random)) add(commonChord(s))
    return out.slice(0, count)
  }
  if (c.inversion) add(bassAsRoot(c), 'bass')
  // A seventh chord: the triad under it first (the fourth note overlooked).
  if (chordTones(c.root, c.quality, 4).length === 4) add({ ...c, quality: TRIAD_OF[c.quality], inversion: 0 }, 'triad')
  add(otherColour(c), 'colour')
  for (const s of shuffleWith(sharingTwo(c), random)) add(s, 'shared')
  for (const s of shuffleWith(COMMON, random)) add(commonChord(s))
  // The bass trap and the colour first, then a shared chord: the rest are fillers.
  return out.slice(0, count)
}

const art = (v: Voicing, extra: Partial<ChordArtItem> = {}): Illustration => ({
  kind: 'chords',
  staff: v.staff,
  items: [{ notes: v.notes, ...(v.broken && { broken: true, collapse: true }), ...extra }],
})

/** The chord sounding: an arpeggio as written, then gathered into the block it makes. */
export function voicingSound(v: Voicing): SoundPart[] {
  const block: SoundPart = { notes: stacked(v.notes).map((n) => n.midi), together: true }
  return v.broken ? [{ notes: v.notes.map((n) => n.midi) }, block] : [block]
}

const meta = (v: Voicing, ask: Ask, extra: Partial<ReadMeta> = {}): ReadMeta => ({
  ask,
  chord: v.chord,
  staff: v.staff,
  texture: v.broken ? 'broken' : 'block',
  notes: v.notes,
  ...extra,
})

const semitoneText = (n: number) => `${n} yarım ses`

/** Traps by option index; the wrong options start at 1. */
function trapsOf(traps: (Trap | undefined)[]): Partial<Record<number, Trap>> {
  const out: Partial<Record<number, Trap>> = {}
  traps.forEach((t, i) => {
    if (t) out[i + 1] = t
  })
  return out
}

/** Root, third, fifth (and seventh) of the chord, spelled. */
const rootPosition = (c: ReadChord) => chordTones(c.root, c.quality, 4)

/** "Boşluğun hemen üstündeki nota kök: Do." and the like: how the root is found here. */
function rootHow(v: Voicing): string {
  const root = noteName(v.chord.root)
  if (v.broken) return `Notaları topla ve kardan adama diz (${names(rootPosition(v.chord))}): kök ${root}.`
  // Renkli akorlar (an augmented chord stacks in thirds like a triad): the lowest note is the root.
  if (isColour(v.chord.quality) && v.chord.quality !== 'aug' && !v.chord.inversion)
    return v.staff === 'grand' ? `Sol elin notası kök: ${root}.` : `Renkli akorda kök en alttaki notadır: ${root}.`
  if (v.staff === 'grand') return `Sağ eldeki notaları kardan adama diz: kök ${root}.`
  if (v.chord.inversion && rootPosition(v.chord).length === 4)
    return `Yan yana iki notaya (ikiliye) bak: üstteki nota kök: ${root}.`
  return v.chord.inversion
    ? `Boşluğun (dörtlünün) hemen üstündeki nota kök: ${root}.`
    : `Kök durumda kök en alttaki notadır: ${root}.`
}

/** "Bu akor hangisi?": the name among the tempting wrong ones. */
export function nameQuestion(
  v: Voicing,
  random: () => number,
  optionCount = 3,
  mode: Distract = 'colour',
  pool: ReadChord[] = [],
): ChoiceQuestion {
  const wrong = wrongChords(v.chord, optionCount - 1, random, mode, pool)
  const quality = v.chord.quality
  const tones = rootPosition(v.chord)
  const colour =
    quality === 'major' || quality === 'minor' || quality === 'dim'
      ? ` Kökten üçlüye ${semitoneText((pc(tones[1]) - pc(tones[0]) + 12) % 12)}: ${QUALITY_WORDS[quality]!.toLowerCase()}.`
      : ''
  return {
    type: 'choice',
    topic: 'name',
    prompt: v.broken ? 'Bu arpej hangi akor?' : 'Bu akor hangisi?',
    art: art(v),
    options: [readName(v.chord), ...wrong.map((w) => readName(w.chord))],
    answer: 0,
    explain: isColour(quality) ? `${rootHow(v)} ${colourHow(v.chord)}` : `${rootHow(v)}${colour} ${readName(v.chord)}.`,
    read: { ...meta(v, 'name'), traps: trapsOf(wrong.map((w) => w.trap)) },
    solvedSound: voicingSound(v),
    optionSounds: [voicingSound(v), ...wrong.map(() => null)],
  }
}

/** "Bu akorun kökü hangisi?": the chord's own notes to choose from, or a key to press. */
export function rootQuestion(v: Voicing, byKey = false): Question {
  const explain = rootHow(v)
  const base = {
    topic: 'root',
    art: art(v),
    explain,
    read: meta(v, 'root'),
    solvedSound: voicingSound(v),
  }
  if (byKey)
    return {
      ...base,
      type: 'key',
      prompt: 'Bu akorun köküne klavyede bas (hangi oktavda olursa).',
      pitchClass: pc(v.chord.root),
    } satisfies KeyQuestion
  const tones = rootPosition(v.chord)
  const bass = bassTone(v.chord)
  const options = tones.map(noteName)
  const traps: Partial<Record<number, Trap>> = {}
  tones.forEach((t, i) => {
    if (i > 0 && t.letter === bass.letter && t.acc === bass.acc) traps[i] = 'bass'
  })
  return {
    ...base,
    type: 'choice',
    prompt: 'Bu akorun kökü hangisi?',
    options,
    answer: 0,
    read: { ...base.read, traps },
  }
}

/** "Hangi çevrimde?": kök durum, 1., 2. (and 3.) çevrim; the lowest note says. */
export function inversionQuestion(v: Voicing): ChoiceQuestion {
  const size = rootPosition(v.chord).length
  const labels = INVERSION_LABELS.slice(0, size)
  const bass = bassTone(v.chord)
  const degree = ['kökü', 'üçlüsü', 'beşlisi', 'yedilisi'][v.chord.inversion]
  const options = [labels[v.chord.inversion], ...labels.filter((_, i) => i !== v.chord.inversion)]
  return {
    type: 'choice',
    topic: 'inversion',
    prompt: v.broken ? 'Bu arpej hangi çevrimde?' : 'Bu akor hangi çevrimde?',
    art: art(v),
    options,
    answer: 0,
    explain: `En alttaki nota ${noteName(bass)}: akorun (${readName(v.chord)}) ${degree}. ${labels[v.chord.inversion]}.`,
    read: { ...meta(v, 'inversion'), traps: trapsOf(options.slice(1).map(() => 'inversion')) },
    solvedSound: voicingSound(v),
  }
}

/** The colours of the seventh chords, as options, and how each is built. */
const SEVENTH_WORDS: Partial<Record<ChordQuality, { word: string; how: string }>> = {
  dom7: { word: 'Dominant 7', how: 'majör üçlü ve kökten 10 yarım ses yukarıda küçük yedili' },
  maj7: { word: 'Majör 7', how: 'majör üçlü ve kökün yarım ses altında (kökten 11 yarım ses) büyük yedili' },
  min7: { word: 'Minör 7', how: 'minör üçlü ve küçük yedili' },
  dim7: { word: 'Eksik 7', how: 'eksik üçlü ve kökten 9 yarım ses yukarıda eksik yedili' },
  hdim7: { word: 'Yarım Eksik 7', how: 'eksik üçlü ve küçük yedili' },
}

/** "Majör mü, minör mü?" (and "eksik mi?" when the lesson has diminished chords); the colour of a seventh chord. */
export function qualityQuestion(
  v: Voicing,
  withDim = false,
  mode: Distract = 'colour',
  pool: ReadChord[] = [],
): ChoiceQuestion {
  const quality = v.chord.quality
  if (isColour(quality) || mode === 'renkli') return colourKindQuestion(v, pool)
  const seventh = SEVENTH_WORDS[quality]
  if (seventh) {
    const words = (withDim ? ['dom7', 'maj7', 'min7', 'dim7', 'hdim7'] : ['dom7', 'maj7', 'min7']).map(
      (q) => SEVENTH_WORDS[q as ChordQuality]!.word,
    )
    const tones = rootPosition(v.chord)
    return {
      type: 'choice',
      topic: 'quality',
      prompt: 'Bu yedili akorun rengi ne?',
      art: art(v),
      options: [seventh.word, ...words.filter((w) => w !== seventh.word).slice(0, withDim ? 3 : 2)],
      answer: 0,
      explain: `Kardan adama diz: ${names(tones)}. ${seventh.how}: ${readName(v.chord)} (${seventh.word.toLowerCase()}).`,
      read: { ...meta(v, 'quality'), traps: { 1: 'colour', 2: 'colour', 3: 'colour' } },
      solvedSound: voicingSound(v),
    }
  }
  const words = withDim ? ['Majör', 'Minör', 'Eksik'] : ['Majör', 'Minör']
  const right = QUALITY_WORDS[quality] ?? 'Majör'
  const tones = rootPosition(v.chord)
  const third = (pc(tones[1]) - pc(tones[0]) + 12) % 12
  const fifth = (pc(tones[2]) - pc(tones[1]) + 12) % 12
  return {
    type: 'choice',
    topic: 'quality',
    prompt: withDim ? 'Bu akorun rengi ne?' : 'Bu akor majör mü, minör mü?',
    art: art(v),
    options: [right, ...words.filter((w) => w !== right)],
    answer: 0,
    explain: `Kardan adama diz: ${names(tones)}. Kökten üçlüye ${semitoneText(third)}, üçlüden beşliye ${semitoneText(fifth)}: ${right.toLowerCase()}.`,
    read: { ...meta(v, 'quality'), traps: { 1: 'colour', 2: 'colour' } },
    solvedSound: voicingSound(v),
  }
}

/** "Bu akorun türü ne?" for a renkli akor: sus4 against sus2 and the triad, 6 against the triad and maj7… */
function colourKindQuestion(v: Voicing, pool: ReadChord[]): ChoiceQuestion {
  const right = KIND_WORDS[v.chord.quality]
  const wrong: { word: string; trap?: Trap }[] = []
  const add = (word: string, trap?: Trap) => {
    if (word !== right && !wrong.some((w) => w.word === word)) wrong.push({ word, trap })
  }
  // Kinds on the same root only (a twin is another root's chord, not another kind), the lesson's own first.
  const kin = colourKin(v.chord).filter((k) => k.trap !== 'twin')
  const known = new Set(pool.map((p) => p.quality))
  for (const k of kin) if (known.has(k.chord.quality)) add(KIND_WORDS[k.chord.quality], k.trap)
  for (const k of kin) add(KIND_WORDS[k.chord.quality], k.trap)
  for (const p of pool) add(KIND_WORDS[p.quality])
  const picked = wrong.slice(0, 2)
  return {
    type: 'choice',
    topic: 'quality',
    prompt: 'Bu akorun türü ne?',
    art: art(v),
    options: [right, ...picked.map((w) => w.word)],
    answer: 0,
    explain: colourHow(v.chord),
    read: { ...meta(v, 'quality'), traps: trapsOf(picked.map((w) => w.trap)) },
    solvedSound: voicingSound(v),
  }
}

/** "Sembolü hangisi?": C, C/E, Am/C… among the root-position one, the bass-as-root one and the other colour. */
export function symbolQuestion(
  v: Voicing,
  random: () => number,
  mode: Distract = 'colour',
  pool: ReadChord[] = [],
): ChoiceQuestion {
  const c = v.chord
  const size = rootPosition(c).length
  const renkli = mode === 'renkli' || isColour(c.quality)
  const [known, later] = byKnown(colourKin(c), pool)
  const tries: { chord: ReadChord; trap?: Trap }[] = renkli
    ? [
        ...(c.inversion ? [{ chord: { ...c, inversion: 0 as Inversion }, trap: 'inversion' as const }] : []),
        ...known,
        ...shuffleWith(pool, random).map((p) => ({ chord: { ...p, inversion: 0 as Inversion } })),
        ...later,
      ]
    : [
        ...(c.inversion ? [{ chord: bassAsRoot(c), trap: 'bass' as const }] : []),
        {
          chord: { ...c, inversion: (c.inversion ? 0 : 1 + Math.floor(random() * (size - 1))) as Inversion },
          trap: 'inversion',
        },
        { chord: otherColour(c), trap: 'colour' },
        { chord: { ...c, inversion: ((c.inversion + 1) % size) as Inversion }, trap: 'inversion' },
      ]
  const right = letterSymbol(c)
  const wrong: { text: string; trap?: Trap }[] = []
  for (const t of tries) {
    const text = letterSymbol(t.chord)
    if (text !== right && !wrong.some((w) => w.text === text)) wrong.push({ text, trap: t.trap })
  }
  const picked = wrong.slice(0, 3)
  const bass = bassTone(c)
  return {
    type: 'choice',
    topic: 'symbol',
    prompt: 'Bu akorun sembolü hangisi?',
    art: art(v),
    options: [right, ...picked.map((w) => w.text)],
    answer: 0,
    explain: renkli
      ? `${colourHow(c)} Sembolü ${right}.`
      : `${readName(c)}${c.inversion ? `, altta ${noteName(bass)}` : ''}: ${right}.`,
    read: { ...meta(v, 'symbol'), traps: trapsOf(picked.map((w) => w.trap)) },
    solvedSound: voicingSound(v),
  }
}

/** "Boşluk nerede?": a triad's fourth is on top in the first inversion, at the bottom in the second. */
export function gapQuestion(v: Voicing): ChoiceQuestion {
  const words = ['Boşluk yok', 'Üstte', 'Altta']
  const inv = v.chord.inversion
  const why = [
    'Notalar birer nota atlayarak dizili, boşluk yok: kök durum.',
    'Üstteki iki nota arasında dörtlü var: boşluk üstte, 1. çevrim.',
    'Alttaki iki nota arasında dörtlü var: boşluk altta, 2. çevrim.',
  ]
  return {
    type: 'choice',
    topic: 'gap',
    prompt: 'Bu akorda boşluk nerede?',
    art: art(v),
    options: [words[inv], ...words.filter((_, i) => i !== inv)],
    answer: 0,
    explain: why[inv],
    read: { ...meta(v, 'gap'), traps: { 1: 'inversion', 2: 'inversion' } },
    solvedSound: voicingSound(v),
  }
}

/** "Renkli nota akorun neresi?": root, third or fifth of the chord, wherever it is written. */
export function partsQuestion(v: Voicing, random: () => number): ChoiceQuestion {
  const tones = rootPosition(v.chord)
  const at = Math.floor(random() * v.notes.length)
  const note = v.notes[at]
  const part = tones.findIndex((t) => t.letter === note.letter && t.acc === note.acc)
  const words = toneWords(v.chord.quality)
  // Letters above the root, an octave added for a ninth (kökten 8 nota yukarıda).
  const steps = toneSteps(v.chord.quality)[part][1]
  return {
    type: 'choice',
    topic: 'parts',
    prompt: 'Renkli nota akorun neresi?',
    art: art(v, { pointer: at }),
    options: [words[part], ...words.filter((_, i) => i !== part)],
    answer: 0,
    explain: `Renkli nota ${noteName(note)}. Kök ${noteName(v.chord.root)}${part ? `; ${noteName(note)} kökten ${steps} nota yukarıda` : ''}: ${words[part].toLocaleLowerCase('tr')}.`,
    read: { ...meta(v, 'parts'), noCard: true },
    solvedSound: voicingSound(v),
  }
}

/** Line (true) or space of a note on its staff. */
export function onLine(n: ArtNote, staff: 'treble' | 'bass'): boolean {
  const bottom = diatonicIndex(parseNote(staff === 'treble' ? 'E4' : 'G2'))
  const index = (n.octave + 1) * 7 + LETTERS.indexOf(n.letter)
  return (((index - bottom) % 2) + 2) % 2 === 0
}

/** "Notalar nerede?": a root-position triad sits all on lines or all in spaces; an inversion is mixed. */
export function shapeQuestion(v: Voicing): ChoiceQuestion {
  const staff = v.staff === 'bass' ? 'bass' : 'treble'
  const lines = v.notes.map((n) => onLine(n, staff))
  const right = lines.every(Boolean) ? 0 : lines.every((l) => !l) ? 1 : 2
  const words = ['Hepsi çizgide', 'Hepsi aralıkta', 'Karışık']
  return {
    type: 'choice',
    topic: 'shape',
    prompt: 'Bu akorun notaları nerede duruyor?',
    art: art(v),
    options: [words[right], ...words.filter((_, i) => i !== right)],
    answer: 0,
    explain:
      right === 2
        ? 'Notalardan biri ötekilerden farklı yerde: akorda bir boşluk var, yani akor çevrimde.'
        : `Kök durumdaki üç sesli akor bir kardan adamdır: notalarının hepsi ${right === 0 ? 'çizgide' : 'aralıkta'}.`,
    read: { ...meta(v, 'shape'), noCard: true },
    solvedSound: voicingSound(v),
  }
}

/** "Hangisi Fa Majör?": pictures to choose from; the wrong ones are tempting chords, written the same way. */
export function pictureQuestion(
  v: Voicing,
  others: { voicing: Voicing; trap?: Trap }[],
  by: 'name' | 'symbol' = 'name',
): ChoiceQuestion & { optionArt: Illustration[] } {
  const inv = v.chord.inversion ? `, ${INVERSION_LABELS[v.chord.inversion].toLowerCase()}` : ''
  return {
    type: 'choice',
    topic: 'picture',
    prompt: by === 'symbol' ? `Hangisi ${letterSymbol(v.chord)}?` : `Hangisi ${readName(v.chord)}${inv}?`,
    options: [readName(v.chord), ...others.map((o) => readName(o.voicing.chord))],
    answer: 0,
    optionArt: [art(v), ...others.map((o) => art(o.voicing))],
    explain: `${readName(v.chord)}${inv}: ${names(v.broken ? stacked(v.notes) : v.notes)}.`,
    read: { ...meta(v, 'picture'), traps: trapsOf(others.map((o) => o.trap)) },
    solvedSound: voicingSound(v),
    optionSounds: [voicingSound(v), ...others.map((o) => voicingSound(o.voicing))],
  }
}

/** The chords the wrong pictures show, with their traps: the caller writes them like the right one. */
export const pictureChords = (
  c: ReadChord,
  count: number,
  random: () => number,
  mode: Distract = 'colour',
  pool: ReadChord[] = [],
): { chord: ReadChord; trap?: Trap }[] =>
  wrongChords(c, count, random, mode, pool).map((w) => ({
    ...w,
    chord: { ...w.chord, inversion: c.inversion < rootPosition(w.chord).length ? c.inversion : 0 },
  }))

/** "En alttaki nota hangisi?" (on both staves: the left hand's note). */
export function bassQuestion(v: Voicing): ChoiceQuestion {
  const low = [...v.notes].sort((a, b) => a.midi - b.midi)[0]
  const tones = rootPosition(v.chord)
  const right = noteName(low)
  const options = [right, ...tones.map(noteName).filter((n) => n !== right)]
  return {
    type: 'choice',
    topic: 'bass',
    prompt: v.staff === 'grand' && !v.broken ? 'Sol el hangi notayı çalıyor?' : 'En alttaki nota hangisi?',
    art: art(v),
    options,
    answer: 0,
    explain: `En alttaki nota ${right}: ${INVERSION_LABELS[v.chord.inversion].toLowerCase()} (${readName(v.chord)}).`,
    read: meta(v, 'bass'),
    solvedSound: voicingSound(v),
  }
}

/** "Bu arpej nasıl ilerliyor?": up, down, a wave (or leaping). */
export function directionQuestion(v: Voicing, shapes: (keyof typeof SHAPE_LABELS)[]): ChoiceQuestion {
  const shape = v.shape!
  const choices = [...new Set([shape, ...shapes.filter((s) => s !== shape)])].slice(0, 3)
  const how: Record<string, string> = {
    up: 'Notalar en alttan en üste çıkıyor.',
    down: 'Notalar en üstten en alta iniyor.',
    wave: 'Notalar önce çıkıp sonra iniyor: bir dalga.',
    leap: 'Notalar komşuya değil, atlayarak gidiyor: alt, üst, orta, üst.',
    open: 'Notalar geniş aralıklarla, bir oktavı aşarak çıkıyor.',
  }
  return {
    type: 'choice',
    topic: 'direction',
    prompt: 'Bu arpej nasıl ilerliyor?',
    art: art(v),
    options: choices.map((s) => SHAPE_LABELS[s]),
    answer: 0,
    explain: how[shape] ?? SHAPE_LABELS[shape],
    read: { ...meta(v, 'direction'), noCard: true },
    solvedSound: voicingSound(v),
  }
}

/** "Bu arpejde kaç farklı nota var?": the names counted once, however many octaves they come in. */
export function countQuestion(v: Voicing): ChoiceQuestion {
  const names = new Set(v.notes.map(noteName))
  const right = names.size
  const options = [right, right + 1, right === 3 ? 2 : right - 1, right + 2].slice(0, 3)
  return {
    type: 'choice',
    topic: 'count',
    prompt: v.broken ? 'Bu arpejde kaç farklı nota var?' : 'Bu akorda kaç farklı nota var?',
    art: art(v),
    options: options.map(String),
    answer: 0,
    explain: `${v.notes.length} nota çalınıyor, ama yalnız ${right} farklı ad var: ${[...names].join(', ')}. Oktavı başka olan aynı nota sayılmaz.`,
    read: { ...meta(v, 'count'), noCard: true },
    solvedSound: voicingSound(v),
  }
}
