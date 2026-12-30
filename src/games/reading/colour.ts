// Renkli akorlar (level 9 of the Akor Okuma Atölyesi): suspended, augmented,
// sixth, added-ninth, ninth and power chords. What a reader takes each one
// for, with the reason (the trap): the third that is not there (sus2 against
// sus4), a note added or overlooked (C6 against C, C9 against C7), the same
// notes under another name (Csus2 is Gsus4's notes, C6 is Lam7's: the lowest
// note decides). And how each is built, for the explanations. Pure.

import { chordTones, type ChordQuality, QUALITY_GROUP, TRIAD_OF } from '../../music/chords'
import type { SpelledNote } from '../../music/scales'
import type { Trap } from './meta'
import { noteName, type ReadChord, readName } from './read'

export const isColour = (q: ChordQuality) => QUALITY_GROUP[q] === 'colour'

const tones = (c: ReadChord) => chordTones(c.root, c.quality, 4)
const on = (t: SpelledNote, quality: ChordQuality): ReadChord => ({
  root: { letter: t.letter, acc: t.acc },
  quality,
  inversion: 0,
})
const same = (c: ReadChord, quality: ChordQuality): ReadChord => ({ ...c, quality, inversion: 0 })

/**
 * The chords a reader of `c` is tempted by, the most tempting first, each with its trap. For a plain triad
 * in a lesson of renkli akorlar: the colourful chords on the same root.
 */
export function colourKin(c: ReadChord): { chord: ReadChord; trap: Trap }[] {
  const t = tones(c)
  const kin = (quality: ChordQuality, trap: Trap) => ({ chord: same(c, quality), trap })
  switch (c.quality) {
    case 'sus4':
      return [
        kin('sus2', 'sus'),
        kin('major', 'colour'),
        { chord: on(t[1], 'sus2'), trap: 'twin' },
        kin('minor', 'colour'),
      ]
    case 'sus2':
      return [
        kin('sus4', 'sus'),
        kin('major', 'colour'),
        { chord: on(t[2], 'sus4'), trap: 'twin' },
        kin('minor', 'colour'),
      ]
    case 'aug':
      return [
        kin('major', 'colour'),
        { chord: on(t[1], 'aug'), trap: 'twin' },
        kin('sus4', 'colour'),
        kin('minor', 'colour'),
      ]
    case 'maj6':
      return [
        { chord: on(t[3], 'min7'), trap: 'twin' },
        kin('major', 'added'),
        kin('maj7', 'colour'),
        kin('min6', 'colour'),
      ]
    case 'min6':
      return [
        kin('minor', 'added'),
        kin('maj6', 'colour'),
        { chord: on(t[3], 'hdim7'), trap: 'twin' },
        kin('min7', 'colour'),
      ]
    case 'add9':
      return [kin('major', 'added'), kin('dom9', 'added'), kin('sus2', 'colour'), kin('maj9', 'added')]
    case 'dom9':
      return [kin('dom7', 'added'), kin('maj9', 'colour'), kin('add9', 'added'), kin('min9', 'colour')]
    case 'maj9':
      return [kin('maj7', 'added'), kin('dom9', 'colour'), kin('add9', 'added'), kin('min9', 'colour')]
    case 'min9':
      return [kin('min7', 'added'), kin('dom9', 'colour'), kin('maj9', 'colour'), kin('add9', 'colour')]
    case 'power':
      return [kin('major', 'colour'), kin('minor', 'colour'), kin('sus4', 'added'), kin('sus2', 'added')]
    case 'major':
      return [
        kin('sus4', 'colour'),
        kin('sus2', 'colour'),
        kin('add9', 'added'),
        kin('aug', 'colour'),
        kin('maj6', 'added'),
        kin('power', 'added'),
        kin('minor', 'colour'),
      ]
    case 'minor':
      return [kin('major', 'colour'), kin('min6', 'added'), kin('sus2', 'colour'), kin('min7', 'added')]
    default: {
      // Sevenths: the sixth chord of the same notes (Lam7 is Do6's), the triad under them, the ninth on top.
      const ninth: Partial<Record<ChordQuality, ChordQuality>> = { dom7: 'dom9', maj7: 'maj9', min7: 'min9' }
      const twin: Partial<Record<ChordQuality, ChordQuality>> = { min7: 'maj6', hdim7: 'min6' }
      const out: { chord: ReadChord; trap: Trap }[] = []
      if (twin[c.quality]) out.push({ chord: on(t[1], twin[c.quality]!), trap: 'twin' })
      out.push(kin(TRIAD_OF[c.quality], 'triad'))
      if (ninth[c.quality]) out.push(kin(ninth[c.quality]!, 'added'))
      if (c.quality === 'maj7') out.push(kin('maj6', 'colour'))
      return out
    }
  }
}

/** How a colourful chord is built, from its root: said in the explanations. */
export function colourHow(c: ReadChord): string {
  const t = tones(c)
  const n = t.map(noteName)
  switch (c.quality) {
    case 'sus4':
      return `Üçlü yok: kökün (${n[0]}) üstünde dörtlü ${n[1]} ve beşli ${n[2]}. Asılı dörtlü: ${readName(c)}.`
    case 'sus2':
      return `Üçlü yok: kökün (${n[0]}) hemen üstünde ikili ${n[1]}, sonra beşli ${n[2]}. Asılı ikili: ${readName(c)}.`
    case 'aug':
      return `İki büyük üçlü üst üste: ${n.join('-')}. Beşli yarım ses yükseldi: ${readName(c)}.`
    case 'maj6':
    case 'min6':
      return `Üç sesli akorun (${n.slice(0, 3).join('-')}) üstünde kökten altılı ${n[3]}; en alttaki nota ${n[0]}: ${readName(c)}.`
    case 'add9':
      return `Üç sesli akor (${n.slice(0, 3).join('-')}) ve eklenen dokuzlu ${n[3]}, yedili yok: ${readName(c)}.`
    case 'dom9':
    case 'maj9':
    case 'min9':
      return `Yedili akorun (${n.slice(0, 4).join('-')}) üstünde dokuzlu ${n[4]}: ${readName(c)}.`
    case 'power':
      return `Yalnız kök (${n[0]}) ve beşli (${n[1]}), üçlü yok: renksiz güç akoru, ${readName(c)}.`
    case 'major':
    case 'minor':
      return `${n.join('-')}: kökün üstünde üçlü ${n[1]} var, ${readName(c)}.`
    default:
      return `${n.join('-')}: ${readName(c)}.`
  }
}
