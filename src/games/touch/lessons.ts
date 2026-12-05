// Ünite "Dokunuş: Dinamik, Legato, Pedal" (after İki El): how a note is
// played, not only which. Strength (p to f, crescendo, the melody over its
// accompaniment) and the pedal need a real keyboard: those lessons carry
// `piano` and never lock the ones after them. Legato and staccato are
// measured from when a key lifts, so they work on every keyboard.

import { parseNote as n } from '../../music/notes'
import { buildBoss } from '../boss/bosses'
import { parseMelody } from '../melody/session'
import type { NoteLesson } from '../noteHunter/lessons'
import { stepsKeyboard } from '../scales/steps'
import type { TheorySpec } from '../theory/quiz'
import { fitKeyboard } from '../../music/notes'
import type { Dynamic } from './dynamics'
import type { TouchStep } from './session'

export interface TouchPassage {
  title: string
  /**
   * Steps as in melodies ("C3+E4"), each with its touch after a colon:
   * a dynamic (p mp mf f) first, then any of `<` crescendo, `>` decrescendo,
   * `.` staccato, `_` legato to the next step, `P` direct pedal, `c` catch the
   * pedal, `C` change the pedal, `B` the melody over the accompaniment.
   */
  notes: string
}

export interface TouchSpec {
  passages: TouchPassage[]
}

/** A passage's steps; `grand` puts each note on its own staff. */
export function parsePassage(text: string, index: number, grand: boolean): TouchStep[] {
  return text
    .trim()
    .split(/\s+/)
    .filter((t) => t !== '|')
    .map((token) => {
      const [keys, flags = ''] = token.split(':')
      const step: TouchStep = parseMelody(keys, grand ? undefined : 'treble', index)[0]
      const dyn = /^(mp|mf|p|f)/.exec(flags)?.[1] as Dynamic | undefined
      const rest = dyn ? flags.slice(dyn.length) : flags
      if (dyn) step.dyn = dyn
      if (rest.includes('<')) step.hairpin = 'cresc'
      if (rest.includes('>')) step.hairpin = 'dim'
      if (rest.includes('.')) step.art = 'staccato'
      if (rest.includes('_')) step.art = 'legato'
      if (rest.includes('P')) step.pedal = 'direct'
      if (rest.includes('c')) step.pedal = 'catch'
      if (rest.includes('C')) step.pedal = 'change'
      if (rest.includes('B')) step.balance = true
      return step
    })
}

export function touchSteps(lesson: NoteLesson): TouchStep[] {
  return (lesson.touch?.passages ?? []).flatMap((p, i) => parsePassage(p.notes, i, !!lesson.grand))
}

/** A Dokunuş lesson: its keyboard fits its passages. */
function touchLesson(l: Omit<NoteLesson, 'notes' | 'length' | 'keyboard' | 'kind' | 'clef'>): NoteLesson {
  const lesson: NoteLesson = {
    ...l,
    kind: 'touch',
    clef: 'treble',
    notes: [],
    length: 0,
    keyboard: { low: 0, high: 0 },
  }
  const steps = touchSteps(lesson)
  lesson.notes = [...new Set(steps.flatMap((s) => s.notes.map((x) => x.midi)))].sort((a, b) => a - b)
  lesson.length = steps.length
  lesson.keyboard = stepsKeyboard(steps)
  return lesson
}

function dragonLesson(id: string, title: string, notes: string[], marks: Dynamic[], length: number): NoteLesson {
  const midis = notes.map(n)
  return {
    id,
    kind: 'dragon',
    piano: 'velocity',
    title,
    description: `Ejderhayı uyandırmadan hazineyi al: ${marks.join(', ')} işaretlerine göre bas`,
    clef: 'treble',
    notes: midis,
    length,
    keyboard: fitKeyboard(midis, { fromDo: true }),
    dragon: { marks },
  }
}

// --- theory -------------------------------------------------------------------

const C_UP = [n('C4'), n('D4'), n('E4'), n('F4'), n('G4')]

const DYNAMICS_THEORY: TheorySpec = {
  topics: { marks: 'Dinamik işaretleri', ear: 'Kulakla ayırmak', hairpins: 'Crescendo ve decrescendo' },
  cards: [
    {
      title: 'Hafif ve güçlü',
      text: 'Piyanonun adı buradan gelir: İtalyanca "piano" hafif, "forte" güçlü demek. Notaların altındaki p hafif, f güçlü çal der. Tuşa ne kadar hızlı basarsan ses o kadar güçlü çıkar.',
      art: { kind: 'touch', signs: ['p', 'f'] },
      sound: [
        { notes: C_UP, velocity: 0.25 },
        { notes: C_UP, velocity: 0.95 },
      ],
    },
    {
      title: 'Arası: mp ve mf',
      text: 'mp (mezzo piyano) biraz hafif, mf (mezzo forte) biraz güçlü demek. Hafiften güçlüye sıra: p, mp, mf, f.',
      art: { kind: 'touch', signs: ['p', 'mp', 'mf', 'f'] },
      sound: [{ notes: [n('C4'), n('C4'), n('C4'), n('C4')], velocity: [0.25, 0.45, 0.65, 0.95] }],
    },
    {
      title: 'Giderek güçlen, giderek hafifle',
      text: 'Açılan çatal (crescendo, kısaca cresc.) her notayı bir öncekinden biraz daha güçlü çal der. Kapanan çatal (decrescendo ya da diminuendo) giderek hafifle der.',
      art: { kind: 'touch', signs: ['cresc', 'dim'] },
      sound: [
        { notes: C_UP, velocity: [0.25, 0.4, 0.55, 0.7, 0.9] },
        { notes: [...C_UP].reverse(), velocity: [0.9, 0.7, 0.55, 0.4, 0.25] },
      ],
    },
    {
      title: 'Senin piyanon, senin aralığın',
      text: 'Her klavye aynı vuruşa farklı güç verir. O yüzden ilk dinamik dersinde senden en hafif ve en güçlü basışını isteyeceğim; puanları senin aralığına göre veririm. Bu dersler gerçek piyano ister: ekranla oynuyorsan atlayabilirsin, sonraki dersler kilitlenmez.',
      art: { kind: 'touch', signs: ['p', 'f'] },
    },
  ],
  questions: [
    {
      type: 'choice',
      topic: 'marks',
      prompt: 'p ne demek?',
      art: { kind: 'touch', signs: ['p'] },
      options: ['Hafif çal', 'Güçlü çal', 'Pedala bas'],
      answer: 0,
      explain: 'p, İtalyanca "piano": hafif.',
    },
    {
      type: 'choice',
      topic: 'marks',
      prompt: 'f ne demek?',
      art: { kind: 'touch', signs: ['f'] },
      options: ['Hızlı çal', 'Güçlü çal', 'Hafif çal'],
      answer: 1,
      explain: 'f, İtalyanca "forte": güçlü.',
    },
    {
      type: 'choice',
      topic: 'marks',
      prompt: 'Hangisi daha hafif?',
      options: ['mf', 'mp'],
      answer: 1,
      explain: 'mp biraz hafif, mf biraz güçlü. Sıra: p, mp, mf, f.',
    },
    {
      type: 'choice',
      topic: 'ear',
      prompt: 'Dinle: ikinci Do birinciden güçlü mü, hafif mi?',
      sound: [{ notes: [n('C4'), n('C4')], velocity: [0.3, 0.95] }],
      options: ['Daha güçlü', 'Daha hafif'],
      answer: 0,
      explain: 'Önce hafif (p), sonra güçlü (f) çaldım.',
    },
    {
      type: 'choice',
      topic: 'ear',
      prompt: 'Dinle: bu dizi güçleniyor mu, hafifliyor mu?',
      sound: [{ notes: C_UP, velocity: [0.9, 0.7, 0.55, 0.4, 0.25] }],
      options: ['Güçleniyor (crescendo)', 'Hafifliyor (decrescendo)'],
      answer: 1,
      explain: 'Her nota bir öncekinden hafifti: decrescendo.',
    },
    {
      type: 'choice',
      topic: 'hairpins',
      prompt: 'Açılan çatal (<) ne ister?',
      art: { kind: 'touch', signs: ['cresc'] },
      options: ['Giderek hızlan', 'Giderek güçlen', 'Giderek hafifle'],
      answer: 1,
      explain: 'Açılan çatal crescendo: giderek güçlen.',
    },
  ],
}

const ARTICULATION_THEORY: TheorySpec = {
  topics: { signs: 'Bağ ve nokta', ear: 'Kulakla ayırmak' },
  cards: [
    {
      title: 'Legato: bağlı çal',
      text: 'Notaların üstündeki yay (bağ) legato çal der: sesler arasında boşluk kalmasın. Bir parmak tuşa basarken öbürü kalkar, sanki notalar birbirine yapışık.',
      art: { kind: 'touch', signs: ['legato'] },
      sound: [{ notes: C_UP, hold: 1.05 }],
    },
    {
      title: 'Staccato: kesik çal',
      text: 'Notanın altındaki ya da üstündeki nokta staccato çal der: tuşa dokun ve hemen bırak, sıcak sobaya dokunur gibi. Notalar kısa ve zıplayan sesler olur.',
      art: { kind: 'touch', signs: ['staccato'] },
      sound: [{ notes: C_UP, hold: 0.25 }],
    },
    {
      title: 'Bilek ve parmak',
      text: 'Legatoda parmakların tuşlarda yürür, bilek yumuşak kalır. Staccatoda bilek hafifçe zıplar. Bunu ekran klavyesinde de çalışabilirsin: tuşu ne zaman bıraktığını ölçerim.',
      art: { kind: 'touch', signs: ['legato', 'staccato'] },
    },
  ],
  questions: [
    {
      type: 'choice',
      topic: 'signs',
      prompt: 'Notaların üstündeki yay ne ister?',
      art: { kind: 'touch', signs: ['legato'] },
      options: ['Kesik çal', 'Bağlı çal', 'Güçlü çal'],
      answer: 1,
      explain: 'Yay (bağ) legato demek: notalar arasında boşluk bırakma.',
    },
    {
      type: 'choice',
      topic: 'signs',
      prompt: 'Notanın yanındaki nokta ne ister?',
      art: { kind: 'touch', signs: ['staccato'] },
      options: ['Kesik çal', 'Uzun tut', 'Pedala bas'],
      answer: 0,
      explain: 'Nokta staccato demek: dokun ve hemen bırak.',
    },
    {
      type: 'choice',
      topic: 'ear',
      prompt: 'Dinle: bu notalar bağlı mı, kesik mi?',
      sound: [{ notes: [...C_UP].reverse(), hold: 0.25 }],
      options: ['Bağlı (legato)', 'Kesik (staccato)'],
      answer: 1,
      explain: 'Notalar kısa ve aralarında boşluk vardı: staccato.',
    },
    {
      type: 'choice',
      topic: 'ear',
      prompt: 'Dinle: bu notalar bağlı mı, kesik mi?',
      sound: [{ notes: C_UP, hold: 1.05 }],
      options: ['Bağlı (legato)', 'Kesik (staccato)'],
      answer: 0,
      explain: 'Sesler birbirine değiyordu: legato.',
    },
  ],
}

const CHORD_C = [n('C4'), n('E4'), n('G4')]
const CHORD_F = [n('C4'), n('F4'), n('A4')]

const PEDAL_THEORY: TheorySpec = {
  topics: { pedal: 'Pedal işaretleri', when: 'Ne zaman basılır' },
  cards: [
    {
      title: 'Sağ pedal',
      text: 'Sağdaki pedal (sustain, uzatma pedalı) basılıyken parmağını kaldırsan da sesler çalmaya devam eder. "Ped." pedala bas, yıldız (✱) pedalı kaldır demek.',
      art: { kind: 'touch', signs: ['ped'] },
    },
    {
      title: 'Doğrudan pedal',
      text: 'En kolayı: akora basarken pedala da bas, akoru bırakırken pedalı da kaldır. Sonraki akordan önce pedal mutlaka kalkmalı, yoksa iki akor birbirine karışır.',
      art: { kind: 'touch', signs: ['ped'] },
      sound: [
        { notes: CHORD_C, together: true },
        { notes: CHORD_F, together: true },
      ],
    },
    {
      title: 'Bağlı pedal',
      text: 'Piyanistlerin en çok kullandığı: yeni akora basarken pedalı kaldır, hemen ardından yeniden bas. Böylece akorlar arasında hiç boşluk kalmaz ama sesler de karışmaz. Ayak, ellerin biraz arkasından gelir.',
      art: { kind: 'touch', signs: ['pedchange'] },
    },
    {
      title: 'Bu dersler pedal ister',
      text: 'Pedal derslerinde piyanonun sağ pedalını kullanırız. Pedalın yoksa ya da ekranla oynuyorsan bu dersleri atlayabilirsin; sonraki dersler kilitlenmez.',
      art: { kind: 'touch', signs: ['ped', 'pedchange'] },
    },
  ],
  questions: [
    {
      type: 'choice',
      topic: 'pedal',
      prompt: '"Ped." ne demek?',
      art: { kind: 'touch', signs: ['ped'] },
      options: ['Pedala bas', 'Pedalı kaldır', 'Hafif çal'],
      answer: 0,
      explain: '"Ped." pedala bas, yıldız (✱) kaldır demek.',
    },
    {
      type: 'choice',
      topic: 'when',
      prompt: 'Doğrudan pedalda pedal ne zaman kalkar?',
      options: ['Hiç kalkmaz', 'Sonraki akordan önce', 'Şarkının sonunda'],
      answer: 1,
      explain: 'Sonraki akordan önce kaldır, yoksa iki akor karışır.',
    },
    {
      type: 'choice',
      topic: 'when',
      prompt: 'Bağlı pedalda pedalı ne zaman kaldırırsın?',
      art: { kind: 'touch', signs: ['pedchange'] },
      options: ['Yeni akora basarken', 'Akordan çok önce', 'Hiç kaldırmam'],
      answer: 0,
      explain: 'Yeni akora basarken kaldır, hemen ardından yeniden bas.',
    },
  ],
}

// --- lessons ------------------------------------------------------------------

const ODE = 'E4 E4 F4 G4 G4 F4 E4 D4 C4 C4 D4 E4 E4 D4 D4'
const ODE_TITLE = 'Neşeye Övgü (An die Freude, Beethoven)'

/** Legato between neighbours that differ (a repeated key has to lift). */
const legatoLine = (notes: string) =>
  notes
    .split(' ')
    .map((x, i, all) => (all[i + 1] && all[i + 1] !== x ? `${x}:_` : x))
    .join(' ')

export const TOUCH_LESSONS: NoteLesson[] = [
  {
    id: 'touch-dyn-intro',
    kind: 'theory',
    title: 'Hafif ve Güçlü',
    description: 'p, mp, mf, f; crescendo ve decrescendo',
    clef: 'treble',
    notes: [],
    length: DYNAMICS_THEORY.questions.length,
    keyboard: { low: n('C4'), high: n('C5') },
    theory: DYNAMICS_THEORY,
  },
  touchLesson({
    id: 'touch-pf',
    piano: 'velocity',
    title: 'p ve f',
    description: 'Aynı notaları önce hafif, sonra güçlü çal',
    touch: {
      passages: [
        { title: 'Hafif', notes: 'C4:p D4:p E4:p F4:p G4:p' },
        { title: 'Güçlü', notes: 'G4:f F4:f E4:f D4:f C4:f' },
        { title: 'Soru ve cevap', notes: 'C4:f E4:f G4:f G4:p E4:p C4:p' },
        { title: 'Yankı', notes: 'E4:f D4:f C4:f E4:p D4:p C4:p' },
      ],
    },
  }),
  dragonLesson('touch-dragon-1', 'Uyuyan Ejderha', ['C4', 'D4', 'E4', 'F4', 'G4'], ['p', 'f'], 14),
  touchLesson({
    id: 'touch-four',
    piano: 'velocity',
    title: 'Dört Basamak',
    description: 'p, mp, mf, f: hafiften güçlüye dört ayrı güç',
    touch: {
      passages: [
        { title: 'Basamak basamak', notes: 'C4:p D4:mp E4:mf F4:f' },
        { title: 'Geri iniş', notes: 'G4:f F4:mf E4:mp D4:p' },
        { title: 'Karışık', notes: 'C4:mf E4:p G4:f E4:mp C4:mf' },
        { title: ODE_TITLE, notes: 'E4:mf E4:mf F4:mf G4:mf G4:f F4:f E4:mp D4:mp C4:p C4:p' },
      ],
    },
  }),
  touchLesson({
    id: 'touch-cresc',
    piano: 'velocity',
    title: 'Crescendo ve Decrescendo',
    description: 'Her nota bir öncekinden biraz güçlü, sonra biraz hafif',
    touch: {
      passages: [
        { title: 'Güçlenerek', notes: 'C4:p D4:< E4:< F4:< G4:<' },
        { title: 'Hafifleyerek', notes: 'G4:f F4:> E4:> D4:> C4:>' },
        { title: 'Dalga', notes: 'C4:p D4:< E4:< F4:< G4:< F4:> E4:> D4:> C4:>' },
        { title: ODE_TITLE, notes: 'C4:p C4:< D4:< E4:< E4:f D4:> D4:>' },
      ],
    },
  }),
  dragonLesson(
    'touch-dragon-2',
    'Ejderhanın Hazinesi',
    ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5'],
    ['p', 'mp', 'mf', 'f'],
    18,
  ),
  touchLesson({
    id: 'touch-balance',
    piano: 'velocity',
    grand: true,
    title: 'Melodi ve Eşlik',
    description: 'Sağ el melodiyi güçlü, sol el eşliği hafif çal',
    touch: {
      passages: [
        {
          title: ODE_TITLE,
          notes: `C3+E4:B E4 G3+F4:B G4 C3+G4:B F4 G3+E4:B D4 C3+C4:B C4 G3+D4:B E4 C3+E4:B D4 G2+D4:B`,
        },
        {
          title: 'Sakin bir ezgi',
          notes: 'C3+G4:B E4 E4 G3+G4:B E4 E4 F3+G4:B E4 G4 G3+D4:B C4',
        },
      ],
    },
  }),
  {
    id: 'touch-art-intro',
    kind: 'theory',
    title: 'Bağlı ve Kesik',
    description: 'Legato yayı, staccato noktası',
    clef: 'treble',
    notes: [],
    length: ARTICULATION_THEORY.questions.length,
    keyboard: { low: n('C4'), high: n('C5') },
    theory: ARTICULATION_THEORY,
  },
  touchLesson({
    id: 'touch-legato',
    title: 'Legato',
    description: 'Notaları birbirine bağla: arada boşluk, üst üste binme olmasın',
    touch: {
      passages: [
        { title: 'Beş parmak yukarı', notes: 'C4:_ D4:_ E4:_ F4:_ G4' },
        { title: 'Beş parmak aşağı', notes: 'G4:_ F4:_ E4:_ D4:_ C4' },
        { title: ODE_TITLE, notes: legatoLine(`${ODE} C4`) },
      ],
    },
  }),
  touchLesson({
    id: 'touch-staccato',
    title: 'Staccato',
    description: 'Dokun ve hemen bırak: kısa, zıplayan notalar',
    touch: {
      passages: [
        { title: 'Zıplayan Do pozisyonu', notes: 'C4:. D4:. E4:. F4:. G4:. F4:. E4:. D4:. C4:.' },
        { title: 'Atlayan notalar', notes: 'C4:. E4:. G4:. E4:. C4:. G4:. C4:.' },
        { title: 'Zıplayan ezgi', notes: 'G4:. G4:. E4:. G4:. G4:. E4:. G4:. A4:. G4:. F4:. E4:. D4:.' },
      ],
    },
  }),
  touchLesson({
    id: 'touch-slur-pairs',
    title: 'Bağlı ve Kesik Birlikte',
    description: 'İki notalık bağlar: birinci bağlı, ikinci kesik',
    touch: {
      passages: [
        { title: 'İkili bağlar', notes: 'C4:_ D4:. E4:_ F4:. G4:_ F4:. E4:_ D4:.' },
        { title: 'Aşağı inen ikililer', notes: 'G4:_ E4:. F4:_ D4:. E4:_ C4:. D4:_ C4:.' },
        { title: 'Uzun bağ, kesik son', notes: 'C4:_ D4:_ E4:_ F4 G4:. G4:. G4:.' },
      ],
    },
  }),
  {
    id: 'touch-pedal-intro',
    kind: 'theory',
    title: 'Pedal',
    description: 'Ped. ve ✱; doğrudan pedal, bağlı pedal',
    clef: 'treble',
    notes: [],
    length: PEDAL_THEORY.questions.length,
    keyboard: { low: n('C4'), high: n('C5') },
    theory: PEDAL_THEORY,
  },
  touchLesson({
    id: 'touch-pedal-direct',
    piano: 'pedal',
    title: 'Doğrudan Pedal',
    description: 'Akorla birlikte pedala bas, sonrakinden önce kaldır',
    touch: {
      passages: [
        { title: 'Do ve Fa', notes: 'C4+E4+G4:P C4+F4+A4:P C4+E4+G4:P C4+F4+A4:P' },
        { title: 'Do, Fa, Sol', notes: 'C4+E4+G4:P C4+F4+A4:P B3+D4+G4:P C4+E4+G4:P' },
      ],
    },
  }),
  touchLesson({
    id: 'touch-pedal-legato',
    piano: 'pedal',
    title: 'Bağlı Pedal',
    description: 'Yeni akora basarken pedalı kaldır, hemen yeniden bas',
    touch: {
      passages: [
        { title: 'Do ve Fa', notes: 'C4+E4+G4:c C4+F4+A4:C C4+E4+G4:C C4+F4+A4:C C4+E4+G4:C' },
        { title: 'I, IV, V, I', notes: 'C4+E4+G4:c C4+F4+A4:C B3+D4+G4:C C4+E4+G4:C' },
      ],
    },
  }),
  touchLesson({
    id: 'touch-pedal-song',
    piano: 'pedal',
    grand: true,
    title: 'Pedallı Şarkı',
    description: 'Sol el bası çalarken pedalı değiştir, sağ el melodiyi çalsın',
    touch: {
      passages: [
        { title: 'Pedallı ezgi', notes: 'C3+G4:c E4 C4 E4 F3+A4:C F4 C4 F4 G3+B4:C G4 D4 G4 C3+C5:C G4 E4 C4' },
      ],
    },
  }),
]

TOUCH_LESSONS.push(
  buildBoss(
    {
      unit: 'touch',
      name: 'Gürültü Devi',
      taunt: 'Ben her şeyi bağıra bağıra çalarım! Sen hafif çalmayı bilir misin?',
      look: {
        body: '#e0567a',
        dark: '#b23356',
        belly: '#ffd0dc',
        shape: 'blob',
        eyes: 2,
        features: ['roundEars', 'teeth'],
      },
      phases: [
        {
          from: 'touch-legato',
          label: 'Legato',
          patch: (l) => ({ touch: { passages: l.touch!.passages.slice(0, 2) } }),
        },
        {
          from: 'touch-staccato',
          label: 'Staccato',
          patch: (l) => ({ touch: { passages: l.touch!.passages.slice(0, 1) } }),
        },
        { from: 'touch-dragon-1', label: 'Uyuyan Ejderha', patch: () => ({ length: 10 }) },
      ],
    },
    TOUCH_LESSONS,
  ),
)
