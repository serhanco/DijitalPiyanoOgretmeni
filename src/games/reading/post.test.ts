import { describe, expect, it } from 'vitest'
import { excerptNotes, pieceScore } from './excerpts'
import { findProgression, numeralOf, parseKey } from './harmony'
import { seededRandom } from './patterns'
import {
  LOST,
  makeShift,
  PostGame,
  ROUND_LENGTH,
  SHIFT_SIZE,
  SPRINT_MS,
  summarizePost,
  writeEnvelope,
  type Envelope,
  type PostEvent,
  type Shift,
} from './post'
import { READING_LEVELS } from './lessons'
import { POST_DECKS, postDeck, senderOf } from './postDecks'
import { letterSymbol, noteName, parseSymbol, type ReadChord, readChord, readName, sameChord } from './read'

const sameKind = (a: ReadChord, b: ReadChord) =>
  a.root.letter === b.root.letter && a.root.acc === b.root.acc && a.quality === b.quality

/** The right box of an envelope, worked out again from the notes its stamp shows. */
function checkEnvelope(deckLevel: number, shift: Shift, e: Envelope, where: string) {
  const deck = postDeck(deckLevel)
  const box = shift.boxes[e.box]
  const m = e.read
  expect(e.labels, where).toEqual(shift.boxes.map((b) => b.label))
  if (deck.label === 'progression') {
    expect(m.numerals, where).toEqual(box.progression!.numerals.slice(0, 4))
    return
  }
  expect(m.chord, where).toBeDefined()
  if (m.notes) {
    const reading = readChord(m.notes, { sixths: m.sixths })
    expect(reading, `${where}: ${m.notes.map(noteName)}`).not.toBeNull()
    const alike =
      m.texture === 'pattern' || m.texture === 'piece' ? sameKind(reading!, m.chord!) : sameChord(reading!, m.chord!)
    expect(alike, `${where}: read ${letterSymbol(reading!)}, box ${box.label}`).toBe(true)
  }
  if (deck.label === 'name') expect(box.label, where).toBe(readName(m.chord!))
  if (deck.label === 'symbol') expect(box.label, where).toBe(letterSymbol(m.chord!))
  if (deck.label === 'degree') expect(numeralOf(m.chord!, shift.key!), where).toBe(box.numeral)
}

describe('Akor Postası: the post of every level', () => {
  it('has a deck for each level', () => {
    expect(POST_DECKS.map((d) => d.level)).toEqual(READING_LEVELS.map((l) => l.level))
  })

  it('writes boxes with different names, and envelopes the notes bear out', () => {
    for (const deck of POST_DECKS)
      for (let seed = 1; seed <= 25; seed++) {
        const random = seededRandom(seed * 31 + deck.level)
        const shift = makeShift(deck, random)
        const where = `level ${deck.level}, seed ${seed}`
        expect(shift.boxes.length, where).toBe(deck.boxes)
        expect(new Set(shift.boxes.map((b) => b.label)).size, `${where}: ${shift.boxes.map((b) => b.label)}`).toBe(
          deck.boxes,
        )
        for (let n = 0; n < SHIFT_SIZE; n++) {
          const box = n % shift.boxes.length
          checkEnvelope(deck.level, shift, writeEnvelope(deck, shift, box, n, random), `${where}, box ${box}`)
        }
      }
  })

  it('answers on the keyboard only where no other box shares the root', () => {
    for (const deck of POST_DECKS)
      for (let seed = 1; seed <= 10; seed++) {
        const shift = makeShift(deck, seededRandom(seed))
        const roots = shift.boxes.map((b) => b.root).filter((r) => r !== null)
        expect(new Set(roots).size).toBe(roots.length)
        if (deck.label === 'progression') expect(roots).toEqual([])
      }
  })

  it('takes golden bars whose chords the notes bear out, each with a box and a sender', () => {
    for (const deck of POST_DECKS)
      for (const ex of deck.golden) {
        const where = `level ${deck.level}: ${ex.piece} bar ${ex.bar + 1}`
        const score = pieceScore(ex.piece)
        if (ex.progression) {
          const p = findProgression(ex.progression)
          expect(p.numerals.length, where).toBe(4)
        } else {
          const notes = excerptNotes(score, { ...ex, ask: 'name' })
          const reading = readChord(notes)
          expect(reading && sameChord(reading, parseSymbol(ex.chord)), `${where}: ${notes.map(noteName)}`).toBe(true)
        }
        if (deck.label === 'degree') expect(numeralOf(parseSymbol(ex.chord), parseKey(ex.key!)), where).not.toBeNull()
        const random = seededRandom(ex.bar + 7)
        const shift = makeShift(deck, random, ex)
        const envelopes = shift.boxes.map((_, i) => writeEnvelope(deck, shift, i, i, random))
        const golden = shift.boxes.findIndex((b) =>
          deck.label === 'progression'
            ? b.progression?.id === ex.progression
            : deck.label === 'degree'
              ? b.numeral === numeralOf(parseSymbol(ex.chord), shift.key!)
              : b.label ===
                (deck.label === 'symbol' ? letterSymbol(parseSymbol(ex.chord)) : readName(parseSymbol(ex.chord))),
        )
        expect(golden, `${where}: ${shift.boxes.map((b) => b.label)}`).toBeGreaterThanOrEqual(0)
        const e = writeEnvelope(deck, shift, golden, 9, random, ex)
        expect(e.golden, where).toMatch(/mektup!$/)
        expect(e.read.texture, where).toBe('piece')
        checkEnvelope(deck.level, shift, e, where)
        envelopes.forEach((x, i) => checkEnvelope(deck.level, shift, x, `${where}, box ${i}`))
      }
    expect(senderOf('bach-bwv999')).toBe('Bach’tan mektup!')
    expect(senderOf('chopin-28-4')).toBe('Chopin’den mektup!')
  })
})

/** Plays a game, answering each envelope after `ms` with `answer` (the right box by default). */
function play(
  game: PostGame,
  { ms = 1200, answer }: { ms?: number; answer?: (e: Envelope, n: number) => number | null } = {},
) {
  const events: PostEvent[] = [...game.start(0)]
  let now = 0
  let n = 0
  for (let step = 0; step < 4000 && !game.over; step++) {
    const e = game.current
    if (e) {
      now += ms
      events.push(...game.tick(now))
      if (game.current === e) {
        const box = answer ? answer(e, n) : e.box
        if (box !== null) game.choose(box, now)
        n++
      }
    } else now += 100
    events.push(...game.tick(now))
  }
  return { events, now }
}

describe('Akor Postası: a round', () => {
  it('brings fifteen envelopes in shifts of five, one golden one, and three stars for a clean round', () => {
    const game = new PostGame(postDeck(4), { mode: 'round', random: seededRandom(3) })
    const { events } = play(game)
    expect(game.over).toBe(true)
    expect(game.envelopes.length).toBe(ROUND_LENGTH)
    expect(events.filter((e) => e.type === 'shift').length).toBe(ROUND_LENGTH / SHIFT_SIZE)
    const golden = game.envelopes.filter((e) => e.golden)
    expect(golden.length).toBe(1)
    expect(golden[0].index).toBeGreaterThanOrEqual(SHIFT_SIZE + 1)
    expect(golden[0].index).toBeLessThan(2 * SHIFT_SIZE)
    // The same box never twice in a row within a shift.
    game.envelopes.forEach((e, i) => {
      if (i % SHIFT_SIZE && !e.golden && !game.envelopes[i - 1].golden)
        expect(e.box).not.toBe(game.envelopes[i - 1].box)
    })
    const s = summarizePost(game)
    expect(s.accuracy).toBe(1)
    expect(s.stars).toBe(3)
    expect(s.failed).toBe(false)
    expect(s.post).toMatchObject({ delivered: 15, lost: 0, firstTry: 15, bestStreak: 15 })
    expect(s.arcade?.score).toBe(14 + 3)
    expect(s.arcade?.golden).toEqual({ shown: 1, caught: 1 })
    expect(s.cards).toEqual([])
    expect(s.message).toContain('15 zarfın hepsi')
  })

  it('loses a letter when the belt runs out, and fails the round with the third', () => {
    const game = new PostGame(postDeck(1), { mode: 'round', random: seededRandom(5) })
    const { events } = play(game, { answer: () => null, ms: 500 })
    expect(events.filter((e) => e.type === 'lost').length).toBe(3)
    expect(game.hearts).toBe(0)
    const s = summarizePost(game)
    expect(s.failed).toBe(true)
    expect(s.stars).toBe(0)
    expect(s.post?.lost).toBe(3)
    expect(game.records.every((r) => r.lost && r.wrong[0] === LOST)).toBe(true)
    // A lost letter is not a wrong answer said.
    expect(s.reading?.confusions).toEqual([])
    expect(s.message).toContain('Kayıp mektuplar')
  })

  it('pushes the envelope on along the belt after a wrong box, and resets the run', () => {
    const game = new PostGame(postDeck(3), { mode: 'round', random: seededRandom(8) })
    game.start(0)
    const e = game.current!
    const wrong = (e.box + 1) % game.shift!.boxes.length
    expect(game.progress(1000)).toBeCloseTo(1000 / game.windowMs)
    expect(game.choose(wrong, 1000)).toBe('wrong')
    expect(game.choose(wrong, 1100)).toBe('ignored')
    expect(game.progress(1000)).toBeCloseTo(1000 / game.windowMs + 0.25)
    expect(game.streak).toBe(0)
    expect(game.choose(e.box, 1200)).toBe('right')
    expect(game.score).toBe(0)
    expect(game.records[0].wrong).toEqual([wrong])
    expect(game.records[0].ms).toBe(1000)
  })

  it('speeds the belt up with a run of right answers', () => {
    const game = new PostGame(postDeck(2), { mode: 'endless', random: seededRandom(2) })
    game.start(0)
    const first = game.windowMs
    let now = 0
    for (let i = 0; i < 12; i++) {
      now += 500
      game.choose(game.current!.box, now)
      while (!game.current) game.tick((now += 100))
    }
    expect(game.streak).toBe(12)
    expect(game.windowMs).toBeLessThan(first * 0.7)
    // Endless: no end but the hearts.
    expect(game.over).toBe(false)
  })

  it('reads the root from a key only where one box has it', () => {
    const game = new PostGame(postDeck(7), { mode: 'round', random: seededRandom(4) })
    game.start(0)
    const box = game.shift!.boxes.findIndex((b) => b.root !== null)
    expect(box).toBeGreaterThanOrEqual(0)
    expect(game.keyBox(60 + game.shift!.boxes[box].root!)).toBe(box)
  })
})

describe('Hızlı Okuma', () => {
  it('counts the chords read in sixty seconds, one try each, and leaves out the one cut off', () => {
    const game = new PostGame(postDeck(1), { mode: 'sprint', random: seededRandom(9) })
    const { now } = play(game, { ms: 1500, answer: (e, n) => (n % 5 === 4 ? (e.box + 1) % 3 : e.box) })
    expect(game.over).toBe(true)
    expect(now).toBeGreaterThanOrEqual(SPRINT_MS)
    const s = summarizePost(game)
    expect(game.envelopes.every((e) => !e.golden)).toBe(true)
    expect(game.records.every((r) => r.ms !== null)).toBe(true)
    expect(s.post?.firstTry).toBe(game.records.filter((r) => !r.wrong.length).length)
    expect(s.arcade?.score).toBe(s.post?.firstTry)
    expect(s.post!.firstTry).toBeGreaterThan(20)
    expect(s.message).toContain(`60 saniyede ${s.post!.firstTry} akor`)
    expect(game.lost).toBe(0)
  })
})
