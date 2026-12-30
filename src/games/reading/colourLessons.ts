// Level 9 of the Akor Okuma Atölyesi, Renkli Akorlar (Serhan's request,
// 2026-12-30): the chords outside triads and sevenths that pop, jazz and
// film music use all the time. Suspended (sus4, sus2), augmented (C+), sixth
// (C6, Am6), added-ninth and ninth chords (Cadd9, C9, Cmaj9, Am9) and the
// power chord (C5); the twins that share their notes (Csus2 and Gsus4, C6
// and Am7) and the symbols. Written by rule, a new chord each time. Data
// only, like `lessons.ts`.

import { art, card, readingLesson, step } from './kit'
import type { ReadStaff } from './voicing'

const T: ReadStaff[] = ['treble']
const TB: ReadStaff[] = ['treble', 'bass']
const G: ReadStaff[] = ['grand']

const SUS = ['Csus4', 'Csus2', 'Gsus4', 'Gsus2', 'Dsus4', 'Dsus2', 'Fsus2', 'Asus4', 'Esus4', 'Asus2']
const AUG = ['C+', 'F+', 'G+', 'D+']
const SIXTHS = ['C6', 'F6', 'G6', 'D6', 'Am6', 'Dm6', 'Em6', 'Gm6']
const NINTHS = ['Cadd9', 'Gadd9', 'Fadd9', 'Dadd9', 'C9', 'G9', 'D9', 'Cmaj9', 'Fmaj9', 'Am9', 'Dm9']
const POWER = ['C5', 'G5', 'D5', 'A5', 'E5', 'F5']
/** Every kind of the level, a few roots each. */
const ALL = [
  'Csus4',
  'Gsus2',
  'Dsus4',
  'C+',
  'G+',
  'C6',
  'Am6',
  'G6',
  'Cadd9',
  'Fadd9',
  'G9',
  'Cmaj9',
  'Dm9',
  'C5',
  'G5',
]

const L9_1 = readingLesson('read-9-1', 'Asılı Akorlar', 'sus4 ve sus2: üçlü nerede?', {
  cards: [
    card(
      'Üçlü nerede?',
      'Majör ve minör akorun rengini ortadaki nota, üçlü verir. Asılı akorda (İngilizcesi suspended, kısaca sus) üçlü yoktur: yerine dörtlü ya da ikili gelir. Kardan adam bozulur, iki nota yan yana durur.',
      art(
        'treble',
        ['C4 E4 G4', { label: 'C', caption: 'üçlü Mi' }],
        ['C4 F4 G4', { label: 'Csus4', caption: 'dörtlü Fa' }],
        ['C4 D4 G4', { label: 'Csus2', caption: 'ikili Re' }],
      ),
    ),
    card(
      'sus4',
      'Kökün üstünde dörtlü ve beşli: Do-Fa-Sol. Fa ile Sol yan yana durur. Sembolü Csus4, adı Do sus4. Üçlüsü olmadığı için ne majör ne minördür; kulağa bir şey bekliyormuş gibi gelir.',
      art(
        'treble',
        ['C4 F4 G4', { label: 'Csus4', marks: ['parts'] }],
        ['G4 C5 D5', { label: 'Gsus4', marks: ['parts'] }],
      ),
    ),
    card(
      'sus2',
      'Kökün hemen üstünde ikili, sonra beşli: Do-Re-Sol. Bu kez kökle ikili yan yana durur. Sembolü Csus2, adı Do sus2.',
      art(
        'treble',
        ['C4 D4 G4', { label: 'Csus2', marks: ['parts'] }],
        ['D4 E4 A4', { label: 'Dsus2', marks: ['parts'] }],
      ),
    ),
    card(
      'Bekleyen dörtlü',
      'Klasik müzikte dörtlü çoğu zaman bir sonraki vuruşta bir nota iner ve üçlü olur: Csus4’ten Do Majöre. Buna 4-3 asma denir; asılı akorun adı buradan gelir. Kadanslarda, ilahilerde, pop şarkılarında sık duyulur.',
      art('treble', ['C4 F4 G4', { label: 'Csus4', caption: '4' }], ['C4 E4 G4', { label: 'C', caption: '3' }]),
    ),
    card(
      'Yan yana iki nota, üç nota',
      'Seviye 6’da yan yana iki nota yedili akorun çevrimi demekti. Önce farklı notaları say: üç nota varsa ve en alttaki notanın üstünde dörtlü ya da ikili duruyorsa asılı akordur. Kök en alttaki notadır.',
    ),
  ],
  steps: [
    step({ ask: ['quality'], chords: [...SUS, 'C', 'G', 'D'], staff: T, distract: 'renkli', count: 4 }),
    step({ ask: ['name'], chords: [...SUS, 'C', 'G', 'F'], staff: T, distract: 'renkli', count: 3 }),
    step({ ask: ['parts'], chords: ['Csus4', 'Gsus2', 'Dsus4', 'Asus2'], staff: T, count: 2 }),
    step({ ask: ['name'], chords: SUS, staff: ['bass'], count: 2 }),
    step({ ask: ['picture'], chords: ['Csus4', 'Dsus2', 'Gsus4', 'Asus2'], staff: T, distract: 'renkli', count: 1 }),
  ],
})

const L9_2 = readingLesson('read-9-2', 'Aynı Notalar, İki Ad', 'Csus2 mi, Gsus4 mü? Do6 mı, Lam7 mi?', {
  cards: [
    card(
      'İkiz akorlar',
      'Do-Re-Sol’ü Do’dan dizersen Csus2: Do’nun üstünde ikili ve beşli. Aynı üç notayı Sol’den dizersen Sol-Do-Re: Gsus4, Sol’ün üstünde dörtlü ve beşli. Notalar aynı, ad farklı.',
      art(
        'treble',
        ['C4 D4 G4', { label: 'Csus2', marks: ['root'] }],
        ['G4 C5 D5', { label: 'Gsus4', marks: ['root'] }],
      ),
    ),
    card(
      'En alttaki nota karar verir',
      'Asılı akorda kök en alttaki notadır; iki portede sol elin notasıdır. Sağ el Sol-Do-Re çalsa da sol el Do basıyorsa akor Csus2’dir. Okurken önce bası bul, sonra üstündeki notaları say.',
      art(
        'grand',
        ['C3 G4 C5 D5', { label: 'Csus2', marks: ['bass'] }],
        ['G2 G4 C5 D5', { label: 'Gsus4', marks: ['bass'] }],
      ),
    ),
    card(
      'Do6 ve La Minör 7',
      'Do-Mi-Sol-La: Do Majörün üstüne kökten altılı La eklenmiş, Do6 (C6). Aynı notaları La’dan dizersen La-Do-Mi-Sol: La Minör 7 (Am7). Yine en alttaki nota söyler: Do en alttaysa Do6, La en alttaysa La Minör 7.',
      art(
        'treble',
        ['C4 E4 G4 A4', { label: 'C6', sixths: true, marks: ['root'] }],
        ['A4 C5 E5 G5', { label: 'Am7', marks: ['root'] }],
      ),
    ),
    card(
      'Bir ikiz daha',
      'Re Minör 6 (Re-Fa-La-Si) ile Si Yarım Eksik 7 (Si-Re-Fa-La) de aynı dört nota. Ses aynı, sembol farklı: caz ve pop notalarında ikisini de görürsün. Bu derste kural hep aynı: en alttaki nota köktür.',
      art('treble', ['D4 F4 A4 B4', { label: 'Dm6', sixths: true }], ['B4 D5 F5 A5', { label: 'Bø7' }]),
    ),
  ],
  steps: [
    step({
      ask: ['name'],
      chords: ['Csus2', 'Gsus4', 'Dsus2', 'Asus4', 'Fsus2', 'Gsus2', 'Dsus4'],
      staff: T,
      options: 4,
      count: 3,
    }),
    step({
      ask: ['root'],
      chords: ['Csus2', 'Gsus4', 'Dsus2', 'Asus4', 'C6', 'Am7'],
      staff: G,
      sixths: true,
      count: 3,
    }),
    step({
      ask: ['name'],
      chords: ['C6', 'Am7', 'F6', 'Dm7', 'G6', 'Em7'],
      staff: T,
      sixths: true,
      distract: 'renkli',
      count: 3,
    }),
    step({
      ask: ['symbol'],
      chords: ['Csus2', 'Gsus4', 'C6', 'Am7', 'Dsus2', 'Asus4', 'Dm6'],
      staff: T,
      sixths: true,
      distract: 'renkli',
      count: 2,
    }),
    step({ ask: ['name'], chords: ['Csus2', 'Gsus4', 'C6', 'Am7', 'G6', 'Em7'], staff: G, sixths: true, count: 1 }),
  ],
})

const L9_3 = readingLesson('read-9-3', 'Artık ve Altılı', 'C+, C6, Am6', {
  cards: [
    card(
      'Artık akor',
      'İki büyük üçlü üst üste: Do-Mi-Sol♯. Majör akorun beşlisi yarım ses yükselmiş; buna artık akor denir (İngilizcesi augmented). Sembolü C+, bazen Caug. Kulağa gergin, bir yere gidecekmiş gibi gelir.',
      art('treble', ['C4 E4 G4', { label: 'C' }], ['C4 E4 G#4', { label: 'C+', marks: ['parts'] }]),
    ),
    card(
      'Çevrilince de aynı görünür',
      'Artık akorun notaları eşit aralıklı: her biri bir öncekinden 4 yarım ses yukarıda. Çevirince yine iki büyük üçlü duyulur; kulak kökü bulamaz. Okurken harflere bak: Mi-Sol♯-Do yazılmışsa harfler Do’dan dizilir (Do-Mi-Sol♯), akor C+/E. Mi-Sol♯-Si♯ yazılmışsa kök Mi’dir: E+.',
      art(
        'treble',
        ['C4 E4 G#4', { label: 'C+' }],
        ['E4 G#4 C5', { label: 'C+/E', marks: ['gap'] }],
        ['E4 G#4 B#4', { label: 'E+' }],
      ),
    ),
    card(
      'Altılı akor',
      'Majör akorun üstüne kökten altılı ekle: Do-Mi-Sol-La, Do6 (C6). Minör akora eklersen La-Do-Mi-Fa♯: La Minör 6 (Am6). Altılı, beşlinin bir tam ses üstüne düşer.',
      art(
        'treble',
        ['C4 E4 G4 A4', { label: 'C6', sixths: true, marks: ['parts'] }],
        ['A4 C5 E5 F#5', { label: 'Am6', sixths: true, marks: ['parts'] }],
      ),
    ),
    card(
      'Altılı mı, yedili mi?',
      'Altılı da yedili de dördüncü nota. Beşlinin hemen üstündeyse (bir tam ses) altılıdır: C6’da La. Kökün oktavının hemen altındaysa yedilidir: C7’de Si♭, Cmaj7’de Si. Aradaki fark tek bir notanın yeri.',
      art(
        'treble',
        ['C4 E4 G4 A4', { label: 'C6', sixths: true }],
        ['C4 E4 G4 Bb4', { label: 'C7' }],
        ['C4 E4 G4 B4', { label: 'Cmaj7' }],
      ),
    ),
  ],
  steps: [
    step({ ask: ['name'], chords: [...AUG, 'C', 'G', 'F'], staff: T, distract: 'renkli', count: 2 }),
    step({ ask: ['symbol'], chords: ['C+', 'F+', 'G+'], inversions: [1, 2], staff: T, count: 1 }),
    step({ ask: ['quality'], chords: [...AUG, ...SIXTHS], staff: T, sixths: true, count: 3 }),
    step({ ask: ['name'], chords: [...SIXTHS, 'Am7', 'Dm7'], staff: TB, sixths: true, distract: 'renkli', count: 3 }),
    step({ ask: ['parts'], chords: ['C6', 'G6', 'C+', 'F+'], staff: T, sixths: true, count: 1 }),
    step({ ask: ['picture'], chords: ['C6', 'F6', 'G6', 'C+'], staff: T, sixths: true, distract: 'renkli', count: 1 }),
  ],
})

const L9_4 = readingLesson('read-9-4', 'Dokuzlu Akorlar', 'Cadd9, C9, Cmaj9, Am9', {
  cards: [
    card(
      'Eklenen dokuzlu',
      'Majör akorun üstüne kökün bir oktav yukarısındaki ikiliyi ekle: Do-Mi-Sol-Re, Cadd9 (Do add9). İngilizce add “ekle” demek: yedili yok, yalnız dokuzlu eklendi. Re bazen akorun içinde, Mi’nin hemen altında yazılır (Do-Re-Mi-Sol); yine add9’dur.',
      art('treble', ['C4 E4 G4 D5', { label: 'Cadd9', marks: ['parts'] }], ['C4 D4 E4 G4', { label: 'Cadd9' }]),
    ),
    card(
      'Beş katlı kardan adam',
      'Yedili akorun üstüne bir kat daha: dokuzlu. Sol-Si-Re-Fa-La: Sol9 (G9), dominant 7 ve dokuzlu. Do-Mi-Sol-Si-Re: Do Majör 9 (Cmaj9). Re-Fa-La-Do-Mi: Re Minör 9 (Dm9). Beş nota, yine birer nota atlayarak: hepsi çizgide ya da hepsi aralıkta.',
      art(
        'treble',
        ['G4 B4 D5 F5 A5', { label: 'G9', marks: ['parts'] }],
        ['C4 E4 G4 B4 D5', { label: 'Cmaj9' }],
        ['D4 F4 A4 C5 E5', { label: 'Dm9' }],
      ),
    ),
    card(
      'add9 mu, 9 mu?',
      'Önce farklı notaları say. Dört nota ve yedili yoksa add9. Beş nota ve yedili de varsa dokuzlu akor: yedili küçükse 9 (C9), büyükse maj9 (Cmaj9), alttaki akor minörse m9 (Cm9). Rengi yine alttaki üç sesli akor ve yedili verir.',
      art(
        'treble',
        ['C4 E4 G4 D5', { label: 'Cadd9' }],
        ['C4 E4 G4 Bb4 D5', { label: 'C9' }],
        ['C4 E4 G4 B4 D5', { label: 'Cmaj9' }],
      ),
    ),
  ],
  steps: [
    step({ ask: ['count'], chords: NINTHS, staff: T, count: 2 }),
    step({ ask: ['quality'], chords: NINTHS, staff: T, count: 3 }),
    step({ ask: ['name'], chords: [...NINTHS, 'C', 'G7', 'Cmaj7'], staff: T, distract: 'renkli', count: 3 }),
    step({ ask: ['parts'], chords: ['Cadd9', 'G9', 'Fadd9', 'Dm9'], staff: T, count: 1 }),
    step({ ask: ['symbol'], chords: NINTHS, staff: T, count: 2 }),
    step({ ask: ['root'], chords: ['Cadd9', 'Gadd9', 'Fadd9', 'Dadd9'], staff: G, count: 1 }),
  ],
})

const L9_5 = readingLesson('read-9-5', 'Güç Akoru ve Semboller', 'C5 ve renkli akor sembolleri', {
  cards: [
    card(
      'Güç akoru',
      'Yalnız kök ve beşli: Do-Sol. Üçlüsü olmadığı için ne majör ne minördür, rengi yoktur. Rock ve pop eşliklerinde, sol elde çok sık görülür: sembolü C5. Üstüne kökün oktavı eklenirse (Do-Sol-Do) yine C5’tir.',
      art(
        'treble',
        ['C4 G4', { label: 'C5', marks: ['parts'] }],
        ['C4 G4 C5', { label: 'C5' }],
        ['G4 D5', { label: 'G5' }],
      ),
    ),
    card(
      'Sembol sözlüğü',
      'Harf kökü söyler, arkasındaki ek türü: C majör, Cm minör, C° eksik, C+ artık, Csus4 ve Csus2 asılı, C6 ve Cm6 altılı, C7, Cmaj7 ve Cm7 yedili, Cadd9 eklenen dokuzlu, C9, Cmaj9 ve Cm9 dokuzlu, C5 güç akoru. Bölü işaretinden sonraki harf en alttaki notadır: C/E.',
    ),
    card(
      'Okuma sırası',
      'Renkli bir akoru okurken: önce en alttaki notayı bul, sonra farklı notaları say, sonra en alttaki notadan yukarı say: üçlü var mı, yerinde ikili ya da dörtlü mü var, altılı, yedili ya da dokuzlu eklenmiş mi? Bulduğun eki harfin arkasına yaz.',
      art(
        'treble',
        ['C4 F4 G4', { label: 'Csus4' }],
        ['C4 E4 G#4', { label: 'C+' }],
        ['C4 E4 G4 A4', { label: 'C6', sixths: true }],
        ['C4 E4 G4 D5', { label: 'Cadd9' }],
      ),
    ),
  ],
  steps: [
    step({ ask: ['name'], chords: [...POWER, 'C', 'Am', 'G'], staff: TB, distract: 'renkli', count: 2 }),
    step({ ask: ['symbol'], chords: ALL, staff: T, sixths: true, count: 4 }),
    step({
      ask: ['picture'],
      chords: ['C5', 'Csus4', 'Cadd9', 'C6', 'G9', 'F+'],
      staff: T,
      sixths: true,
      bySymbol: true,
      count: 2,
    }),
    step({ ask: ['quality'], chords: ALL, staff: T, sixths: true, count: 2 }),
  ],
})

const L9_6 = readingLesson('read-9-6', 'Seviye 9 Sınavı', 'Asılı, artık, altılı, dokuzlu, güç akoru', {
  cards: [
    card(
      'Sınav',
      'On iki soru: renkli akorlar. En alttaki notayı bul, farklı notaları say, kökten yukarı say: üçlü var mı, ne eklenmiş? İkiz akorlarda kökü en alttaki nota söyler.',
    ),
  ],
  shuffle: true,
  steps: [
    step({ ask: ['name'], chords: ALL, staff: TB, sixths: true, options: 4, count: 4 }),
    step({ ask: ['quality'], chords: ALL, staff: T, sixths: true, count: 2 }),
    step({ ask: ['symbol'], chords: ALL, staff: T, sixths: true, count: 2 }),
    step({ ask: ['root'], chords: ['Csus2', 'Gsus4', 'C6', 'Am7', 'Gadd9'], staff: G, sixths: true, count: 2 }),
    step({
      ask: ['picture'],
      chords: ['Csus4', 'C+', 'C6', 'Cadd9', 'C5'],
      staff: T,
      sixths: true,
      bySymbol: true,
      count: 1,
    }),
    step({ ask: ['parts'], chords: ['Gsus4', 'Dsus2', 'Cadd9', 'G6'], staff: T, sixths: true, count: 1 }),
  ],
})

export const COLOUR_LEVEL = {
  level: 9,
  title: 'Renkli Akorlar',
  text: 'sus4, sus2, artık, altılı, dokuzlu, güç akoru',
  lessons: [L9_1, L9_2, L9_3, L9_4, L9_5, L9_6],
}
