import { describe, expect, it } from 'vitest'
import { chordTones, INVERSION_LABELS, toneSteps, toneWords, TRIAD_OF } from '../../music/chords'
import { LETTER_SEMITONES, pitchClass } from '../../music/notes'
import type { SpelledNote } from '../../music/scales'
import { parseScore } from '../etudes/score'
import { score as bwv846 } from '../etudes/data/bach-bwv846'
import { score as furElise } from '../etudes/data/beethoven-woo59'
import { score as chopin20 } from '../etudes/data/chopin-28-20'
import type { ChoiceQuestion, Question } from '../theory/quiz'
import { QuizSession } from '../theory/quiz'
import { buildReading } from './build'
import { colourHow, colourKin } from './colour'
import { barChord, excerptEvents, excerptNotes, excerptQuestion, pieceScore } from './excerpts'
import { findProgression, numeralChord, numeralOf, parseKey } from './harmony'
import {
  BRIDGE_GATHER,
  BRIDGE_SEE_CHORD,
  BRIDGE_SEE_INVERSION,
  READING_LESSONS,
  READING_LEVELS,
  readingLevelsDone,
  readingOpen,
} from './lessons'
import { classifyBar } from './patterns'
import { findPiece, READING_PIECES } from './pieces'
import { bassAsRoot, KIND_WORDS, otherColour, sharingTwo, wrongChords } from './questions'
import { letterSymbol, noteName, parseSymbol, type ReadChord, readChord, readName, sameChord, slashName } from './read'
import { summarizeReading } from './report'
import type { Excerpt } from './spec'
import { blockVoicing, brokenVoicing, notesOf, SHAPE_LABELS, STAFF_RANGE } from './voicing'

/** A repeatable random source (mulberry32). */
function seeded(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const read = (text: string) => readChord(notesOf(text))
const pcOf = (n: Pick<SpelledNote, 'letter' | 'acc'>) => pitchClass(LETTER_SEMITONES[n.letter] + n.acc)
const ALL_LESSONS = [...READING_LESSONS, BRIDGE_SEE_CHORD, BRIDGE_SEE_INVERSION, BRIDGE_GATHER]

describe('reading a chord from its notes', () => {
  it('reads triads in every inversion by their letters', () => {
    expect(letterSymbol(read('C4 E4 G4')!)).toBe('C')
    expect(letterSymbol(read('E4 G4 C5')!)).toBe('C/E')
    expect(letterSymbol(read('G3 C4 E4')!)).toBe('C/G')
    expect(letterSymbol(read('A3 C4 E4')!)).toBe('Am')
    expect(letterSymbol(read('F#4 A4 D5')!)).toBe('D/F♯')
    expect(letterSymbol(read('B3 D4 F4')!)).toBe('B°')
    expect(letterSymbol(read('Bb3 D4 F4')!)).toBe('B♭')
    expect(letterSymbol(read('C4 Eb4 G4')!)).toBe('Cm')
  })

  it('reads sevenths, also without their fifth', () => {
    expect(letterSymbol(read('G3 B3 D4 F4')!)).toBe('G7')
    expect(letterSymbol(read('B3 D4 F4 G4')!)).toBe('G7/B')
    expect(read('G2 B3 F4')).toMatchObject({ quality: 'dom7', noFifth: true })
    expect(letterSymbol(read('C4 E4 G4 B4')!)).toBe('Cmaj7')
    expect(letterSymbol(read('C3 D4 F4 A4')!)).toBe('Dm7/C')
    expect(letterSymbol(read('G3 Bb3 C#4 E4')!)).toBe('C♯°7/G')
    expect(letterSymbol(read('B3 D4 F4 A4')!)).toBe('Bø7')
  })

  it('takes doubled notes and octaves as one chord, the lowest note giving the inversion', () => {
    expect(letterSymbol(read('C3 C4 E4 G4 C5')!)).toBe('C')
    expect(letterSymbol(read('E2 C4 G4 C5 E5')!)).toBe('C/E')
  })

  it('reads nothing from two notes, a cluster or a note outside the chord', () => {
    expect(read('C4 E4')).toBeNull()
    expect(read('C4 D4 E4')).toBeNull()
    expect(read('C4 E4 G4 F#4')).toBeNull()
    // The pitches of Do Majör spelled as no chord: Do-Fa♭-Sol is neither a stack of thirds nor a sus4.
    expect(read('C4 Fb4 G4')).toBeNull()
    // Do-Mi-La♭ is a chord by its letters: La♭-Do-Mi, La♭ Artık over its third.
    expect(letterSymbol(read('C4 E4 Ab4')!)).toBe('A♭+/C')
  })

  it('reads the renkli akorlar: sus, augmented, sixths, add9, ninths and the power chord', () => {
    const sym = (notes: string, sixths = false) => {
      const r = readChord(notesOf(notes), { sixths })
      return r && letterSymbol(r)
    }
    expect(sym('C4 F4 G4')).toBe('Csus4')
    expect(sym('C4 D4 G4')).toBe('Csus2')
    // The same three notes over Sol: Sol-Do-Re, Gsus4. The lowest note names a sus chord.
    expect(sym('G3 C4 D4')).toBe('Gsus4')
    expect(sym('C4 E4 G#4')).toBe('C+')
    expect(sym('E4 G#4 C5')).toBe('C+/E')
    expect(sym('C4 E4 G4 D5')).toBe('Cadd9')
    expect(sym('C4 D4 E4 G4')).toBe('Cadd9')
    expect(sym('C3 E3 G3 Bb3 D4')).toBe('C9')
    expect(sym('C3 E3 G3 B3 D4')).toBe('Cmaj9')
    expect(sym('A3 C4 E4 G4 B4')).toBe('Am9')
    expect(sym('C3 G3')).toBe('C5')
    expect(sym('C3 G3 C4')).toBe('C5')
    // Do-Mi-Sol-La: a Lam7 over its third by the thirds, Do6 for the reader of sixths.
    expect(sym('C4 E4 G4 A4')).toBe('Am7/C')
    expect(sym('C4 E4 G4 A4', true)).toBe('C6')
    expect(sym('C4 Eb4 G4 A4', true)).toBe('Cm6')
    expect(sym('A3 C4 E4 G4', true)).toBe('Am7')
  })

  it('writes and reads back symbols and solfège names', () => {
    for (const s of ['C', 'C/E', 'Am/C', 'G7/B', 'F#m', 'Bb', 'Dm7/C', 'C#°7/G', 'Cmaj7/B'])
      expect(letterSymbol(parseSymbol(s))).toBe(s.replace('#', '♯').replace('b', '♭'))
    expect(slashName(parseSymbol('G7/B'))).toBe('Sol7/Si')
    expect(slashName(parseSymbol('Am'))).toBe('Lam')
    expect(slashName(parseSymbol('F/C'))).toBe('Fa/Do')
    expect(readName(parseSymbol('Bb'))).toBe('Si♭ Majör')
    expect(() => parseSymbol('C/F')).toThrow()
  })

  it('writes notes from text, on the grand staff by middle C unless a staff is given', () => {
    expect(notesOf('C4 E4 G4').map((n) => n.midi)).toEqual([60, 64, 67])
    expect(notesOf('F#3 Bb4').map((n) => [n.midi, n.acc])).toEqual([
      [54, 1],
      [70, -1],
    ])
    expect(notesOf('B3 C4 C4/1 A3/0', true).map((n) => n.staff)).toEqual([1, 0, 1, 0])
  })
})

describe('the wrong options', () => {
  it('are the mistakes readers make', () => {
    const cOnE = parseSymbol('C/E')
    expect(letterSymbol(bassAsRoot(cOnE))).toBe('Em')
    expect(letterSymbol(bassAsRoot(parseSymbol('C/G')))).toBe('G')
    expect(letterSymbol(otherColour(parseSymbol('Am')))).toBe('A')
    expect(sharingTwo(parseSymbol('C')).map(letterSymbol).sort()).toEqual(['Am', 'Cm', 'Em'].sort())
    const wrong = wrongChords(cOnE, 3, seeded(1))
    expect(wrong.map((w) => w.trap)).toEqual(['bass', 'colour', 'shared'])
    expect(wrong.map((w) => readName(w.chord))).not.toContain('Do Majör')
  })

  it('stay in the same colour among the lesson’s chords before the colours are taught', () => {
    for (let seed = 1; seed < 20; seed++) {
      const wrong = wrongChords(
        parseSymbol('F'),
        2,
        seeded(seed),
        'root',
        ['C', 'F', 'G'].map((s) => parseSymbol(s)),
      )
      expect(wrong).toHaveLength(2)
      expect(wrong.every((w) => w.chord.quality === 'major')).toBe(true)
      expect(wrong[0].trap).toBe('neighbour')
    }
  })
})

describe('the renkli akorlar', () => {
  it('are taken for the chords readers mistake them for', () => {
    const kin = (s: string) => colourKin(parseSymbol(s)).map((k) => `${letterSymbol(k.chord)}:${k.trap}`)
    expect(kin('Csus4').slice(0, 3)).toEqual(['Csus2:sus', 'C:colour', 'Fsus2:twin'])
    expect(kin('Csus2').slice(0, 3)).toEqual(['Csus4:sus', 'C:colour', 'Gsus4:twin'])
    expect(kin('C6')[0]).toBe('Am7:twin')
    expect(kin('Am7')[0]).toBe('C6:twin')
    expect(kin('Dm6')).toContain('Bø7:twin')
    expect(kin('Cadd9')[0]).toBe('C:added')
    expect(kin('C9')[0]).toBe('C7:added')
    expect(kin('C+')).toContain('E+:twin')
    // A twin is the same notes: read from its own lowest note, it is the other chord.
    for (const s of ['Csus4', 'Csus2', 'C6', 'Am7', 'Dm6', 'Gsus4', 'F6']) {
      const c = parseSymbol(s)
      const twin = colourKin(c).find((k) => k.trap === 'twin')!.chord
      const names = (x: ReadChord) => chordTones(x.root, x.quality, 4).map(noteName).sort()
      expect(names(twin), s).toEqual(names(c))
      const notes = blockVoicing(twin, 'treble', seeded(2)).notes
      expect(letterSymbol(readChord(notes, { sixths: true })!), s).toBe(letterSymbol(twin))
    }
  })

  it('name their parts and explain how they are built', () => {
    expect(toneWords(parseSymbol('Csus4').quality)).toEqual(['Kök', 'Dörtlü', 'Beşli'])
    expect(toneWords(parseSymbol('Csus2').quality)).toEqual(['Kök', 'İkili', 'Beşli'])
    expect(toneWords(parseSymbol('C9').quality)).toEqual(['Kök', 'Üçlü', 'Beşli', 'Yedili', 'Dokuzlu'])
    expect(colourHow(parseSymbol('Csus4'))).toContain('Fa')
    expect(colourHow(parseSymbol('C6'))).toContain('La')
    expect(colourHow(parseSymbol('C5'))).toContain('üçlü yok')
  })
})

describe('voicings', () => {
  const chords = ['C', 'Dm', 'Em', 'F', 'G', 'Am', 'Bb', 'F#m', 'Eb', 'G7', 'Cmaj7', 'Dm7'].map((s) => parseSymbol(s))
  const inRange = (midis: number[], [low, high]: [number, number]) => midis.every((m) => m >= low && m <= high)

  it('write block chords that read back as the chord, on each staff', () => {
    for (let seed = 1; seed < 40; seed++)
      for (const c of chords)
        for (let inversion = 0; inversion < (c.quality.includes('7') ? 4 : 3); inversion++)
          for (const staff of ['treble', 'bass', 'grand'] as const) {
            const chord = { ...c, inversion: inversion as 0 | 1 | 2 | 3 }
            const v = blockVoicing(chord, staff, seeded(seed))
            const reading = readChord(v.notes)!
            expect(sameChord(reading, chord), `${letterSymbol(chord)} on ${staff}`).toBe(true)
            if (staff === 'grand') {
              expect(
                inRange(
                  v.notes.filter((n) => n.staff === 1).map((n) => n.midi),
                  STAFF_RANGE.bass,
                ),
              ).toBe(true)
              expect(
                inRange(
                  v.notes.filter((n) => n.staff === 0).map((n) => n.midi),
                  STAFF_RANGE.treble,
                ),
              ).toBe(true)
            } else
              expect(
                inRange(
                  v.notes.map((n) => n.midi),
                  STAFF_RANGE[staff],
                ),
              ).toBe(true)
          }
  })

  it('break triads into shapes that still read as the chord', () => {
    const triads = chords.filter((c) => !c.quality.includes('7'))
    for (let seed = 1; seed < 20; seed++)
      for (const c of triads)
        for (let inversion = 0; inversion < 3; inversion++)
          for (const shape of Object.keys(SHAPE_LABELS) as (keyof typeof SHAPE_LABELS)[]) {
            const chord = { ...c, inversion: inversion as 0 | 1 | 2 }
            const v = brokenVoicing(chord, shape, seed % 2 ? 'treble' : 'bass', seeded(seed))
            expect(sameChord(readChord(v.notes)!, chord), `${letterSymbol(chord)} ${shape}`).toBe(true)
            const midis = v.notes.map((n) => n.midi)
            if (shape === 'up') expect(midis).toEqual([...midis].sort((a, b) => a - b))
            if (shape === 'down') expect(midis).toEqual([...midis].sort((a, b) => b - a))
            if (shape === 'split') {
              expect(v.staff).toBe('grand')
              expect(v.notes.slice(0, 3).every((n) => n.staff === 1)).toBe(true)
              expect(v.notes.slice(3).every((n) => n.staff === 0)).toBe(true)
            }
          }
  })
})

/** The same root and colour, whatever the inversion. */
const sameKind = (a: ReadChord, b: ReadChord) =>
  a.root.letter === b.root.letter && a.root.acc === b.root.acc && a.quality === b.quality

/** The right option of a question, worked out again from the notes it shows. */
function checkQuestion(q: Question, where: string) {
  const m = q.read!
  expect(m, where).toBeDefined()
  if (q.type === 'choice') {
    expect(q.answer, where).toBe(0)
    expect(new Set(q.options).size, `${where}: options ${q.options}`).toBe(q.options.length)
    expect(q.options.length, where).toBeGreaterThanOrEqual(2)
  }
  if (!m.notes || !m.chord) return
  const reading = readChord(m.notes, { sixths: m.sixths })
  expect(reading, `${where}: ${m.notes.map(noteName)}`).not.toBeNull()
  // In an accompaniment pattern the chord is named, not its inversion (a walking bass is no inversion).
  const alike = m.texture === 'pattern' ? sameKind(reading!, m.chord) : sameChord(reading!, m.chord)
  expect(alike, `${where}: read ${letterSymbol(reading!)}, asked ${letterSymbol(m.chord)}`).toBe(true)
  if (q.type === 'key') {
    expect(m.ask).toBe('root')
    expect(q.pitchClass).toBe(pcOf(reading!.root))
    return
  }
  const right = q.options[0]
  const names = new Set(m.notes.map(noteName))
  const low = [...m.notes].sort((a, b) => a.midi - b.midi)[0]
  switch (m.ask) {
    case 'name':
      expect(right, where).toBe(readName(reading!))
      break
    case 'root':
      expect(right, where).toBe(noteName(reading!.root))
      break
    case 'inversion':
      expect(right, where).toBe(INVERSION_LABELS[reading!.inversion])
      break
    case 'symbol':
      expect(right, where).toBe(letterSymbol(reading!))
      break
    case 'quality':
      expect(right, where).toBe(KIND_WORDS[reading!.quality])
      break
    case 'gap':
      expect(right, where).toBe(['Boşluk yok', 'Üstte', 'Altta'][reading!.inversion])
      break
    case 'bass':
      expect(right, where).toBe(noteName(low))
      break
    case 'count':
      expect(right, where).toBe(String(names.size))
      break
    case 'degree':
      expect(right, where).toBe(numeralOf(reading!, parseKey(m.key!)))
      break
    case 'direction': {
      const midis = m.notes.map((n) => n.midi)
      const up = midis.every((x, i) => i === 0 || x > midis[i - 1])
      const down = midis.every((x, i) => i === 0 || x < midis[i - 1])
      if (up) expect(right, where).toBe(SHAPE_LABELS.up)
      if (down) expect(right, where).toBe(SHAPE_LABELS.down)
      break
    }
    case 'picture': {
      const c = q as ChoiceQuestion
      expect(c.optionArt, where).toHaveLength(c.options.length)
      const drawn = c.optionArt!.map((a) =>
        a.kind === 'chords' ? readChord(a.items[0].notes, { sixths: m.sixths }) : null,
      )
      expect(sameChord(drawn[0]!, m.chord), where).toBe(true)
      // No wrong picture is the asked chord in disguise.
      for (const d of drawn.slice(1)) expect(d && readName(d), where).not.toBe(readName(m.chord))
      break
    }
    case 'parts': {
      const art = q.art!
      if (art.kind !== 'chords') throw new Error(where)
      const note = art.items[0].notes[art.items[0].pointer!]
      const steps = ('cdefgab'.indexOf(note.letter) - 'cdefgab'.indexOf(reading!.root.letter) + 7) % 7
      // A second above the root is the ninth in a chord that has one (Do add9's Re).
      const ninth = toneSteps(reading!.quality).some(([, n]) => n === 8)
      expect(right, where).toBe(
        ['Kök', ninth ? 'Dokuzlu' : 'İkili', 'Üçlü', 'Dörtlü', 'Beşli', 'Altılı', 'Yedili'][steps],
      )
      break
    }
  }
}

describe('every lesson', () => {
  it('has unique ids, a level each, explanation cards and a quiz', () => {
    const ids = ALL_LESSONS.map((l) => l.id)
    expect(new Set(ids).size).toBe(ids.length)
    expect(READING_LEVELS.map((l) => l.lessons.length)).toEqual([5, 3, 6, 6, 7, 5, 5, 5, 6, 5])
    expect(READING_LEVELS.map((l) => l.level)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10])
    for (const l of ALL_LESSONS) {
      expect(l.kind).toBe('reading')
      expect(l.reading!.cards.length, l.id).toBeGreaterThan(0)
    }
    expect([BRIDGE_SEE_CHORD, BRIDGE_SEE_INVERSION, BRIDGE_GATHER].every((l) => l.bridge)).toBe(true)
  })

  it('writes quizzes whose every answer is right by the notes drawn', () => {
    for (const lesson of ALL_LESSONS)
      for (let seed = 1; seed <= 25; seed++) {
        const spec = buildReading(lesson.reading!, seeded(seed))
        expect(spec.questions.length, lesson.id).toBeGreaterThanOrEqual(5)
        spec.questions.forEach((q, i) => checkQuestion(q, `${lesson.id} #${i} seed ${seed} (${q.read?.ask})`))
        for (const t of new Set(spec.questions.map((q) => q.topic))) expect(spec.topics[t], t).toBeTruthy()
      }
  })

  it('never asks the same rule-written chord twice in a row', () => {
    for (const lesson of ALL_LESSONS.filter((l) => !l.reading!.shuffle))
      for (let seed = 1; seed <= 10; seed++) {
        const qs = buildReading(lesson.reading!, seeded(seed)).questions
        qs.slice(1).forEach((q, i) => {
          const a = qs[i].read
          const b = q.read
          // Questions on the chord itself (a cadence or a progression question names its last chord too).
          const onChord = (x: typeof a) => !['key', 'cadence', 'progression', 'missing', 'find'].includes(x!.ask)
          if (a?.chord && b?.chord && a.texture !== 'piece' && b.texture !== 'piece' && a.ask === b.ask && onChord(a))
            expect(
              letterSymbol(a.chord) === letterSymbol(b.chord) && a.staff === b.staff,
              `${lesson.id} #${i + 1}`,
            ).toBe(false)
        })
      }
  })

  it('draws on its cards the chords their labels name', () => {
    let checked = 0
    for (const lesson of ALL_LESSONS)
      for (const c of lesson.reading!.cards) {
        if (c.art?.kind !== 'chords') continue
        for (const item of c.art.items) {
          let want: ReadChord | null = null
          try {
            want = item.label ? parseSymbol(item.label) : null
          } catch {
            continue
          }
          if (!want) continue
          const reading = readChord(item.notes, { sixths: item.sixths })
          expect(reading && sameChord(reading, want), `${lesson.id}: ${item.notes.map(noteName)} ≠ ${item.label}`).toBe(
            true,
          )
          checked++
        }
      }
    expect(checked).toBeGreaterThan(60)
  })

  it('sounds the chord once read', () => {
    const spec = buildReading(READING_LESSONS[5].reading!, seeded(3))
    for (const q of spec.questions) expect(q.solvedSound?.length).toBeGreaterThan(0)
  })
})

describe('bars from real pieces', () => {
  const excerpts = ALL_LESSONS.flatMap((l) =>
    l.reading!.steps.flatMap((s) => ('excerpt' in s ? [{ lesson: l.id, ex: s.excerpt as Excerpt }] : [])),
  )

  it('come from public domain scores that parse', () => {
    for (const s of [bwv846, furElise, chopin20, ...READING_PIECES.map((p) => p.score!)]) {
      // Public Domain, but for the approved Moonlight typesetting, which names its typesetter and licence.
      if (s.id === 'beethoven-27-2') {
        expect(s.licence).toBe('CC BY-SA 2.5')
        expect(s.typesetter).toBe('Stewart Holmes')
        expect(READING_PIECES.find((p) => p.id === s.id)!.origin).toContain('Stewart Holmes')
      } else expect(s.licence, s.id).toBe('Public Domain')
      expect(parseScore(s).bars.length, s.id).toBe(s.bars)
    }
    expect(bwv846.bars).toBe(35)
    expect(chopin20.bars).toBe(13)
    expect(furElise.excerpt).toEqual({ from: 1, to: 23, of: 126 })
    for (const p of READING_PIECES) {
      expect(p.original, p.id).toBeTruthy()
      expect(p.origin, p.id).toBeTruthy()
    }
    // Every piece a lesson reads from has its card (title, original title, origin).
    for (const { ex } of excerpts) expect(findPiece(ex.piece)?.original, ex.piece).toBeTruthy()
    // BWV 999 comes from a guitar typesetting, moved back to C minor: its card says so.
    expect(findPiece('bach-bwv999')!.origin).toContain('gitar dizgisinden')
  })

  it('name the chord their notes make, checked against the score', () => {
    expect(excerpts.length).toBeGreaterThanOrEqual(60)
    for (const { lesson, ex } of excerpts) {
      const where = `${lesson}: ${ex.piece} bar ${ex.bar + 1}${ex.beats ? ` beats ${ex.beats}` : ''}`
      const score = pieceScore(ex.piece)
      expect(ex.bar, where).toBeGreaterThanOrEqual(ex.bars[0])
      expect(ex.bar, where).toBeLessThanOrEqual(ex.bars[1])
      expect(ex.bars[1], where).toBeLessThan(score.bars.length)
      expect(excerptEvents(score, ex).length, where).toBeGreaterThan(0)
      const reading = readChord(excerptNotes(score, ex))
      expect(reading, `${where}: ${excerptNotes(score, ex).map(noteName)}`).not.toBeNull()
      expect(letterSymbol(reading!), where).toBe(letterSymbol(parseSymbol(ex.chord)))
      for (let seed = 1; seed <= 5; seed++) checkQuestion(excerptQuestion(ex, seeded(seed)), where)
    }
  })

  it('ask about patterns, degrees, bars, progressions and pedal points the notes bear out', () => {
    const asked = new Set(excerpts.map(({ ex }) => ex.ask))
    for (const a of ['pattern', 'degree', 'find', 'progression', 'pedal'] as const) expect(asked.has(a), a).toBe(true)
    for (const { lesson, ex } of excerpts) {
      const where = `${lesson}: ${ex.piece} bar ${ex.bar + 1} (${ex.ask})`
      const score = pieceScore(ex.piece)
      const bars = Array.from({ length: ex.bars[1] - ex.bars[0] + 1 }, (_, i) => ex.bars[0] + i)
      const q = excerptQuestion(ex, seeded(1))
      switch (ex.ask) {
        case 'pattern':
          // The pattern named is the one the bar's notes make.
          expect(classifyBar(score, ex.bar), where).toBe(ex.pattern)
          break
        case 'degree': {
          const numeral = numeralOf(parseSymbol(ex.chord), parseKey(ex.key!))
          expect(numeral, where).toBeTruthy()
          expect(q.options[0], where).toBe(numeral)
          break
        }
        case 'find': {
          // The chord asked for is in its bar and in no other bar shown.
          const chords = bars.map((b) => barChord(score, b))
          const asked = parseSymbol(ex.chord)
          bars.forEach((b, i) =>
            expect(!!chords[i] && sameKind(chords[i]!, asked), `${where}: bar ${b + 1}`).toBe(b === ex.bar),
          )
          expect(q.options[0], where).toBe(`${ex.bar - ex.bars[0] + 1}. ölçü`)
          break
        }
        case 'progression': {
          // Every bar is the progression's chord (by its triad: Dm7 counts as ii).
          const k = parseKey(ex.key!)
          const p = findProgression(ex.progression!)
          expect(p.numerals.length, where).toBe(bars.length)
          bars.forEach((b, i) => {
            const c = barChord(score, b)!
            const want = numeralChord(k, p.numerals[i])
            expect(c, `${where}: bar ${b + 1}`).not.toBeNull()
            expect(
              c.root.letter === want.root.letter &&
                c.root.acc === want.root.acc &&
                TRIAD_OF[c.quality] === TRIAD_OF[want.quality],
              `${where}: bar ${b + 1} is ${letterSymbol(c)}, ${p.numerals[i]} is ${letterSymbol(want)}`,
            ).toBe(true)
          })
          expect(q.options[0], where).toBe(p.name)
          break
        }
        case 'pedal': {
          // The same lowest note in every bar, and the chords above it change.
          const lows = bars.map((b) => {
            const notes = excerptNotes(score, { ...ex, bar: b, bars: [b, b], beats: undefined })
            return Math.min(...notes.map((n) => n.midi))
          })
          expect(new Set(lows).size, where).toBe(1)
          const above = bars.map((b) => barChord(score, b, true))
          expect(above.every(Boolean), where).toBe(true)
          expect(new Set(above.map((c) => noteName(c!.root))).size, where).toBeGreaterThan(1)
          break
        }
      }
      if (ex.above) {
        // Over a pedal point: the held bass is the lowest note, and no note of the chord read.
        const all = excerptEvents(score, ex).flatMap((e) => e.notes)
        const low = all.reduce((a, b) => (b.midi < a.midi ? b : a))
        const chord = parseSymbol(ex.chord)
        expect(noteName(chord.root) === noteName(low), where).toBe(false)
        expect(q.art?.kind === 'score' && q.art.answer, where).toBe(letterSymbol({ ...chord, inversion: 0 }))
      }
    }
  })

  it('give a symbol question three options, also for a chord in root position', () => {
    const q = excerptQuestion(
      { piece: 'beethoven-woo59', bars: [11, 11], bar: 11, chord: 'E', ask: 'symbol' },
      seeded(1),
    )
    expect(q.options).toHaveLength(3)
    expect(q.options[0]).toBe('E')
  })

  it('read Bach’s prelude bar by bar', () => {
    const score = pieceScore('bach-bwv846')
    const bars = ['C', 'Dm7/C', 'G7/B', 'C', 'Am/C', 'D7/C', 'G/B', 'Cmaj7/B', 'Am7', 'D7', 'G']
    bars.forEach((chord, bar) => {
      const reading = readChord(
        excerptNotes(score, { piece: 'bach-bwv846', bars: [bar, bar], bar, chord, ask: 'name' }),
      )
      expect(letterSymbol(reading!), `bar ${bar + 1}`).toBe(letterSymbol(parseSymbol(chord)))
    })
  })
})

describe('the levels', () => {
  const stars = (ids: string[]) => (id: string) => (ids.includes(id) ? 1 : 0)

  it('open one after another, a level after a star in the one before', () => {
    expect(readingOpen('read-1-1', stars([]))).toBe(true)
    expect(readingOpen('read-1-2', stars([]))).toBe(false)
    expect(readingOpen('read-1-2', stars(['read-1-1']))).toBe(true)
    expect(readingOpen('read-2-1', stars([]))).toBe(false)
    expect(readingOpen('read-2-1', stars(['read-1-3']))).toBe(true)
    expect(readingOpen('chord-read-1', stars([]))).toBe(false)
  })

  it('are done with a star in every lesson', () => {
    const level1 = READING_LEVELS[0].lessons.map((l) => l.id)
    expect(readingLevelsDone(stars(level1))).toEqual([1])
    expect(readingLevelsDone(stars(level1.slice(1)))).toEqual([])
  })
})

describe('the report', () => {
  it('says what went well and badly, why the wrong answers tempted, and how fast the chords were read', () => {
    const spec = buildReading(BRIDGE_SEE_INVERSION.reading!, seeded(4))
    const quiz = new QuizSession(spec)
    let t = 0
    spec.questions.forEach((q, i) => {
      quiz.open(t)
      if (q.type !== 'choice') throw new Error('choice questions only')
      // The first question answered wrong once (the most tempting wrong option), the rest right.
      if (i === 0) quiz.choose(1, t + 900)
      quiz.choose(0, t + 1500 + i * 100)
      t += 5000
    })
    const s = summarizeReading(spec, quiz.records, 3000)
    expect(s.total).toBe(spec.questions.length)
    expect(s.accuracy).toBeCloseTo((spec.questions.length - 1) / spec.questions.length)
    // The wrong first answer was a guess, not a reading: its time is left out.
    expect(s.reading!.fastestMs).toBe(1600)
    expect(s.reading!.avgMs).toBeCloseTo(1600 + ((spec.questions.length - 2) / 2) * 100)
    expect(s.reading!.previousMs).toBe(3000)
    expect(s.message).toContain('hızlandı')
    expect(s.reading!.traps).toEqual([expect.objectContaining({ trap: 'inversion', count: 1 })])
    expect(s.reading!.confusions[0].count).toBeGreaterThanOrEqual(1)
    // Topics by what was asked, and by inversion since the lesson mixes them.
    expect(s.perCategory.map((c) => c.label)).toContain('Çevrimi bulmak')
    expect(s.perCategory.some((c) => c.id.startsWith('inv-'))).toBe(true)
    // The chords read become review cards, one per chord, inversion and staff.
    expect(s.reading!.cards.length).toBeGreaterThan(0)
    expect(s.reading!.cards.every((c) => c.data.kind === 'read')).toBe(true)
  })

  it('times only the first answer', () => {
    const spec = buildReading(BRIDGE_SEE_CHORD.reading!, seeded(2))
    const quiz = new QuizSession(spec)
    quiz.open(1000)
    const q = spec.questions[0] as ChoiceQuestion
    quiz.choose(1, 1800)
    quiz.choose(0, 4000)
    expect(q.answer).toBe(0)
    expect(quiz.records[0].ms).toBe(800)
  })
})
