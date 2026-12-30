// Harmony as readers name it: keys and their signatures, the degree a chord
// has in a key (Roman numerals: I, ii, V7…), the common progressions (I–IV–V–I,
// pop's four chords, ii–V–I, Pachelbel, the Andalusian cadence, the blues) and
// the four cadences. Used by the Akor Okuma Atölyesi's levels 7 and 8 and by
// the rule-written accompaniments (patterns.ts). Pure.

import { degreeChord, type Inversion } from '../../music/chords'
import { keyAccidentals, parseTonic, tonicName } from '../../music/scales'
import type { ReadChord } from './read'

/** A key: its tonic as a letter name ("G", "Bb", "F#") and its mode. */
export interface HarmonyKey {
  tonic: string
  minor: boolean
}

/** "Gm" → Sol minör, as the score data writes keys. */
export const parseKey = (name: string): HarmonyKey =>
  name.endsWith('m') ? { tonic: name.slice(0, -1), minor: true } : { tonic: name, minor: false }

export const keyCode = (k: HarmonyKey) => `${k.tonic}${k.minor ? 'm' : ''}`

/** "Sol Majör", "La Minör". */
export const keyText = (k: HarmonyKey) => `${tonicName(parseTonic(k.tonic))} ${k.minor ? 'Minör' : 'Majör'}`

/** Sharps (above 0) or flats (below 0) in the key signature. */
export function signature(k: HarmonyKey): number {
  const acc = Object.values(keyAccidentals(parseTonic(k.tonic), k.minor ? 'natural' : 'major'))
  return acc.reduce<number>((n, a) => n + a, 0)
}

const SHARP_ORDER = ['f', 'c', 'g', 'd', 'a', 'e', 'b'] as const
const FLAT_ORDER = ['b', 'e', 'a', 'd', 'g', 'c', 'f'] as const

/** "2 diyez: Fa♯, Do♯", "3 bemol: Si♭, Mi♭, La♭", "diyez ya da bemol yok". */
export function signatureText(n: number): string {
  if (!n) return 'diyez ya da bemol yok'
  const order = n > 0 ? SHARP_ORDER : FLAT_ORDER
  const names = order.slice(0, Math.abs(n)).map((letter) => tonicName({ letter, acc: n > 0 ? 1 : -1 }))
  return `${Math.abs(n)} ${n > 0 ? 'diyez' : 'bemol'}: ${names.join(', ')}`
}

/** The keys read in the Atölye: up to four sharps and four flats, the majors and their relative minors. */
export const MAJOR_KEYS = ['C', 'G', 'D', 'A', 'E', 'F', 'Bb', 'Eb', 'Ab']
export const MINOR_KEYS = ['A', 'E', 'B', 'F#', 'C#', 'D', 'G', 'C', 'F']

/** The relative key: the same signature, the other mode (Do Majör ↔ La Minör). */
export function relativeKey(k: HarmonyKey): HarmonyKey {
  const i = (k.minor ? MINOR_KEYS : MAJOR_KEYS).indexOf(k.tonic)
  if (i < 0) throw new Error(`No relative key for ${keyCode(k)}`)
  return { tonic: (k.minor ? MAJOR_KEYS : MINOR_KEYS)[i], minor: !k.minor }
}

/** The numerals of the triads and seventh chords on a key's degrees (minor: the natural VII and the harmonic V, vii°). */
export const TRIAD_NUMERALS = {
  major: ['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii°'],
  minor: ['i', 'ii°', 'III', 'iv', 'V', 'VI', 'VII', 'vii°'],
}
export const SEVENTH_NUMERALS = {
  major: ['Imaj7', 'ii7', 'iii7', 'IVmaj7', 'V7', 'vi7', 'viiø7'],
  minor: ['iiø7', 'iv7', 'V7', 'VImaj7', 'vii°7'],
}
/** The blues' dominant sevenths on I and IV (V7 is the key's own). */
export const BLUES_NUMERALS = ['I7', 'IV7']
const numeralsOf = (k: HarmonyKey) =>
  k.minor
    ? [...TRIAD_NUMERALS.minor, ...SEVENTH_NUMERALS.minor]
    : [...TRIAD_NUMERALS.major, ...SEVENTH_NUMERALS.major, ...BLUES_NUMERALS]

/** The chord a numeral names in a key. */
export function numeralChord(k: HarmonyKey, numeral: string, inversion: Inversion = 0): ReadChord {
  const { root, quality } = degreeChord(k.tonic, numeral, k.minor)
  return { root, quality, inversion }
}

/** The numeral of a chord in a key (inversion aside), or null when it is not one of the key's own chords. */
export function numeralOf(
  c: Pick<ReadChord, 'root' | 'quality'>,
  k: HarmonyKey,
  numerals = numeralsOf(k),
): string | null {
  return (
    numerals.find((n) => {
      const d = degreeChord(k.tonic, n, k.minor)
      return d.root.letter === c.root.letter && d.root.acc === c.root.acc && d.quality === c.quality
    }) ?? null
  )
}

const ROMAN = ['i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii']

/** The scale degree of a numeral, 0 for the tonic: "V7" → 4, "vii°" → 6. */
export const degreeOf = (numeral: string) => ROMAN.indexOf(numeral.replace(/[^iIvV]/g, '').toLowerCase())

/** What the degrees are called. */
export const DEGREE_NAMES = [
  '1. derece, tonik (evin akoru)',
  '2. derece',
  '3. derece',
  '4. derece, alt dominant',
  '5. derece, dominant',
  '6. derece',
  '7. derece, yeden (eve çeken nota)',
]

/** A progression as players name it: one chord a bar. */
export interface Progression {
  id: string
  /** Its numerals as an option: "I–V–vi–IV". */
  name: string
  numerals: string[]
  minor?: boolean
  /** What it is called, if it has a name of its own. */
  nick?: string
  /** Where it is heard. */
  where: string
}

export const PROGRESSIONS: Progression[] = [
  {
    id: 'basic',
    name: 'I–IV–V–I',
    numerals: ['I', 'IV', 'V', 'I'],
    where: 'Halk ve çocuk şarkıları, ilahiler, marşlar: bir ezgiye eşlik etmenin en temel yolu.',
  },
  {
    id: 'classic',
    name: 'I–ii–V–I',
    numerals: ['I', 'ii', 'V', 'I'],
    where: 'Klasik dönemin ve ilahilerin kadans kalıbı; Bach’ın Do Majör Prelüdü de böyle başlar.',
  },
  {
    id: 'pop',
    name: 'I–V–vi–IV',
    numerals: ['I', 'V', 'vi', 'IV'],
    nick: 'Pop’un dört akoru',
    where: 'Son elli yılın sayısız pop şarkısı bu dört akorla döner.',
  },
  {
    id: 'fifties',
    name: 'I–vi–IV–V',
    numerals: ['I', 'vi', 'IV', 'V'],
    nick: '50’lerin ilerlemesi',
    where: '1950’lerin “doo-wop” şarkıları ve sonraki birçok balad.',
  },
  {
    id: 'two-five-one',
    name: 'ii–V–I',
    numerals: ['ii7', 'V7', 'Imaj7', 'Imaj7'],
    nick: 'Cazın kadansı',
    where: 'Cazın temel taşı: yedili akorlarla, beşliler çemberinde iki adım eve.',
  },
  {
    id: 'circle',
    name: 'vi–ii–V–I',
    numerals: ['vi7', 'ii7', 'V7', 'Imaj7'],
    nick: 'Beşliler çemberinde dönüş',
    where: 'Her akorun kökü bir öncekinin beş ses altında: caz standartları ve şarkıların dönüşleri.',
  },
  {
    id: 'pachelbel',
    name: 'I–V–vi–iii–IV–I–IV–V',
    numerals: ['I', 'V', 'vi', 'iii', 'IV', 'I', 'IV', 'V'],
    nick: 'Pachelbel kalıbı',
    where: 'Johann Pachelbel’in Re Majör Kanonu’ndan (yaklaşık 1700) bugünkü pop şarkılarına.',
  },
  {
    id: 'andalusian',
    name: 'i–VII–VI–V',
    numerals: ['i', 'VII', 'VI', 'V'],
    minor: true,
    nick: 'Endülüs kadansı',
    where: 'Flamenkonun inen bası; birçok pop ve rock şarkısında da duyulur.',
  },
  {
    id: 'minor-pop',
    name: 'i–VI–III–VII',
    numerals: ['i', 'VI', 'III', 'VII'],
    minor: true,
    nick: 'Minörden pop döngüsü',
    where: 'Pop’un dört akoru, minör akordan başlayınca: hüzünlü ama akıcı; birçok film ve oyun müziğinde.',
  },
  {
    id: 'minor',
    name: 'i–iv–V–i',
    numerals: ['i', 'iv', 'V', 'i'],
    minor: true,
    where: 'Minör tonda I–IV–V–I: dominant majördür (yükselen 7. basamak).',
  },
  {
    id: 'blues',
    name: '12 ölçülük blues',
    numerals: ['I7', 'I7', 'I7', 'I7', 'IV7', 'IV7', 'I7', 'I7', 'V7', 'IV7', 'I7', 'V7'],
    nick: '12 ölçülük blues',
    where: 'Blues, rock’n’roll ve caz: üç akor, hepsi yedili, on iki ölçüde.',
  },
]

export const findProgression = (id: string): Progression => {
  const p = PROGRESSIONS.find((x) => x.id === id)
  if (!p) throw new Error(`Unknown progression ${id}`)
  return p
}

/** The chords of numerals in a key. */
export const chordsOf = (k: HarmonyKey, numerals: string[]): ReadChord[] => numerals.map((n) => numeralChord(k, n))

/** How a phrase ends. */
export type Cadence = 'authentic' | 'half' | 'plagal' | 'deceptive'

export const CADENCES: Record<Cadence, { label: string; how: string; text: string }> = {
  authentic: {
    label: 'Tam kadans',
    how: 'V → I',
    text: 'Dominantten toniğe: müzik nokta koyar, “bitti” der.',
  },
  half: {
    label: 'Yarım kadans',
    how: '… → V',
    text: 'Dominantte durur: soru sorar gibi, virgül gibi; devamı beklenir.',
  },
  plagal: {
    label: 'Plagal kadans',
    how: 'IV → I',
    text: 'Alt dominantten toniğe: ilahilerin sonundaki yumuşak “amin”.',
  },
  deceptive: {
    label: 'Aldatıcı kadans',
    how: 'V → vi',
    text: 'Dominant eve dönecekken 6. dereceye kayar: kulak şaşırır.',
  },
}

/** The cadence a phrase's last two chords make, or null. */
export function cadenceOf(numerals: string[]): Cadence | null {
  const [a, b] = numerals.slice(-2).map(degreeOf)
  if (a === 4 && b === 0) return 'authentic'
  if (a === 3 && b === 0) return 'plagal'
  if (a === 4 && b === 5) return 'deceptive'
  if (b === 4) return 'half'
  return null
}

/** Four-bar phrases ending in each cadence, in major and in minor. */
export const CADENCE_PHRASES: Record<Cadence, { major: string[][]; minor: string[][] }> = {
  authentic: {
    major: [
      ['I', 'IV', 'V', 'I'],
      ['I', 'ii', 'V7', 'I'],
      ['I', 'vi', 'V', 'I'],
      ['vi', 'IV', 'V7', 'I'],
    ],
    minor: [
      ['i', 'iv', 'V', 'i'],
      ['i', 'VI', 'V7', 'i'],
    ],
  },
  half: {
    major: [
      ['I', 'IV', 'I', 'V'],
      ['I', 'vi', 'ii', 'V'],
      ['I', 'ii', 'IV', 'V'],
    ],
    minor: [
      ['i', 'iv', 'i', 'V'],
      ['i', 'VI', 'iv', 'V'],
    ],
  },
  plagal: {
    major: [
      ['I', 'V', 'IV', 'I'],
      ['I', 'vi', 'IV', 'I'],
      ['I', 'iii', 'IV', 'I'],
    ],
    minor: [
      ['i', 'V', 'iv', 'i'],
      ['i', 'VI', 'iv', 'i'],
    ],
  },
  deceptive: {
    major: [
      ['I', 'IV', 'V', 'vi'],
      ['I', 'ii', 'V7', 'vi'],
      ['IV', 'I', 'V', 'vi'],
    ],
    minor: [
      ['i', 'iv', 'V', 'VI'],
      ['i', 'iv', 'V7', 'VI'],
    ],
  },
}
