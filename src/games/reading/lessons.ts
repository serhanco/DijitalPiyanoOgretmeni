// The Akor Okuma Atölyesi: lessons that teach only reading chords, broken
// chords and inversions from the staff, easy to hard, in levels; and three
// short bridge lessons in the chords unit. Every lesson is explanation cards
// and a quiz whose questions are written again each time it is played
// (build.ts). The answer keys of the bars taken from real pieces are checked
// against the score data by the tests.

import type { NoteLesson } from '../noteHunter/lessons'
import { COLOUR_LEVEL } from './colourLessons'
import { HARMONY_LEVELS } from './harmonyLessons'
import { MASTER_LEVEL } from './masterLessons'
import { art, card, excerpt, readingLesson, score, step } from './kit'
import type { ReadStaff } from './voicing'

export { readingLesson } from './kit'

export const READING_PREFIX = 'read-'
export const isReadingId = (id: string) => id.startsWith(READING_PREFIX)

/** Major and minor triads without accidentals, and with a few. */
const WHITE = ['C', 'F', 'G', 'Am', 'Dm', 'Em']
const COLOURED = ['C', 'F', 'G', 'D', 'A', 'E', 'Bb', 'Am', 'Dm', 'Em', 'Cm', 'Gm', 'F#m']
const T: ReadStaff[] = ['treble']
const B: ReadStaff[] = ['bass']
const G: ReadStaff[] = ['grand']

// ---- Level 1: Üç sesli akor -------------------------------------------------------------

const SNOWMAN = card(
  'Kardan adam',
  'En sık görülen akor üç seslidir: üç nota, aralarında birer nota atlayarak üst üste durur. Ya üçü de çizgide ya üçü de aralıkta, tıpkı bir kardan adam gibi.',
  art(
    'treble',
    ['C4 E4 G4', { marks: ['snowman'], caption: 'hepsi çizgide' }],
    ['F4 A4 C5', { marks: ['snowman'], caption: 'hepsi aralıkta' }],
  ),
)

const L1_1 = readingLesson('read-1-1', 'Akor Nedir?', 'Kardan adam: kök, üçlü ve beşli', {
  cards: [
    card(
      'Akor',
      'Aynı anda çalınan en az üç notaya akor denir. Portede akorun notaları üst üste yazılır: hepsine birlikte basılır.',
      art('treble', ['C4 E4 G4', { label: 'Do Majör' }]),
    ),
    SNOWMAN,
    card(
      'Kök, üçlü, beşli',
      'Kardan adamın en alttaki notası köktür: akora adını verir. Ortadaki nota kökün üçlüsü, en üstteki beşlisidir.',
      art('treble', ['G4 B4 D5', { marks: ['parts'], label: 'Sol Majör' }]),
    ),
    card(
      'Akorun adı',
      'Kök Do ise akorun adı da Do ile başlar: Do Majör. Bu seviyede önce kökü bulmayı, sonra akorun rengini okumayı öğreneceğiz.',
      art(
        'treble',
        ['C4 E4 G4', { marks: ['root'], label: 'Do Majör' }],
        ['F4 A4 C5', { marks: ['root'], label: 'Fa Majör' }],
        ['G4 B4 D5', { marks: ['root'], label: 'Sol Majör' }],
      ),
    ),
  ],
  steps: [
    step({ ask: ['shape'], chords: WHITE, staff: T, count: 2 }),
    step({ ask: ['parts'], chords: WHITE, staff: T, count: 3 }),
    step({ ask: ['root'], chords: WHITE, staff: T, count: 2 }),
    step({ ask: ['root'], chords: ['C', 'F', 'G'], staff: T, count: 1, byKey: true }),
  ],
})

const L1_2 = readingLesson('read-1-2', 'Kökü Bul, Adını Söyle', 'Do, Fa ve Sol Majör: en alttaki nota kök', {
  cards: [
    card(
      'Önce kök',
      'Kardan adamın en alttaki notasını oku: o kök. Kök Do ise Do Majör, Fa ise Fa Majör, Sol ise Sol Majör. Bu derste bütün akorlar majör.',
      art(
        'treble',
        ['C4 E4 G4', { marks: ['root'], label: 'Do Majör' }],
        ['F4 A4 C5', { marks: ['root'], label: 'Fa Majör' }],
        ['G4 B4 D5', { marks: ['root'], label: 'Sol Majör' }],
      ),
    ),
    card(
      'Başka oktavda da aynı',
      'Aynı akor daha yukarıda ya da aşağıda da yazılabilir; adı değişmez. Ek çizgide bir nota görürsen (Orta Do gibi) bildiğin bir notadan sayarak bul.',
      art('treble', ['C4 E4 G4', { label: 'Do Majör' }], ['C5 E5 G5', { label: 'Do Majör' }]),
    ),
  ],
  steps: [
    step({ ask: ['name'], chords: ['C', 'F', 'G'], staff: T, count: 5, distract: 'root' }),
    step({ ask: ['picture'], chords: ['C', 'F', 'G'], staff: T, count: 1, distract: 'root' }),
    step({ ask: ['root'], chords: ['C', 'F', 'G'], staff: T, count: 2, byKey: true }),
  ],
})

const L1_3 = readingLesson('read-1-3', 'Majör ve Minör', 'Do majörün yedi akoru ve renkleri', {
  cards: [
    card(
      'Do majörün yedi akoru',
      'Do majör gamının her notasının üstüne bir kardan adam kur: yedi akor çıkar. Üçü majör (Do, Fa, Sol), üçü minör (Re, Mi, La), biri eksik (Si).',
      art(
        'treble',
        ['C4 E4 G4', { label: 'Do' }],
        ['D4 F4 A4', { label: 'Rem' }],
        ['E4 G4 B4', { label: 'Mim' }],
        ['F4 A4 C5', { label: 'Fa' }],
        ['G4 B4 D5', { label: 'Sol' }],
        ['A4 C5 E5', { label: 'Lam' }],
        ['B4 D5 F5', { label: 'Si°' }],
      ),
    ),
    card(
      'Majör mü, minör mü?',
      'Rengi kökle üçlü arasındaki uzaklık söyler. Klavyede yarım sesleri say, siyah tuşlar da sayılır: kökten üçlüye 4 yarım ses majör, 3 yarım ses minör. Üçlüden beşliye ise tersi.',
      art(
        'treble',
        ['C4 E4 G4', { label: 'Do Majör', caption: '4 + 3' }],
        ['D4 F4 A4', { label: 'Re Minör', caption: '3 + 4' }],
      ),
    ),
    card(
      'Eksik akor',
      'Si-Re-Fa’da iki aralık da 3 yarım ses: bu akora eksik denir (Si°). Gergin bir renktir; bir sonraki akora geçmek ister.',
      art('treble', ['B4 D5 F5', { label: 'Si Eksik', caption: '3 + 3' }]),
    ),
  ],
  steps: [
    step({ ask: ['quality'], chords: [...WHITE], staff: T, count: 4 }),
    step({ ask: ['quality'], chords: ['B°', 'Dm', 'G', 'Am'], staff: T, count: 1, withDim: true }),
    step({ ask: ['name'], chords: WHITE, staff: T, count: 3 }),
  ],
})

const L1_4 = readingLesson('read-1-4', 'Diyez ve Bemol Rengi Değiştirir', 'Re ve Re Minör, Do ve Do Minör, Si♭ Majör', {
  cards: [
    card(
      'Bir diyez rengi değiştirir',
      'Re-Fa-La minördür. Fa’ya bir diyez gelince kökten üçlüye 4 yarım ses olur: Re-Fa♯-La, Re Majör. Notalar aynı yerde; değişen yalnız işaret.',
      art('treble', ['D4 F4 A4', { label: 'Re Minör' }], ['D4 F#4 A4', { label: 'Re Majör' }]),
    ),
    card(
      'Bemol de değiştirir',
      'Do-Mi-Sol majördür; Mi’ye bemol gelince Do-Mi♭-Sol, Do Minör olur. Kökün kendisinde bir işaret varsa adı da onunla söylenir: Si♭-Re-Fa, Si♭ Majör.',
      art(
        'treble',
        ['C4 E4 G4', { label: 'Do Majör' }],
        ['C4 Eb4 G4', { label: 'Do Minör' }],
        ['Bb4 D5 F5', { label: 'Si♭ Majör' }],
      ),
    ),
    card(
      'Önce işaretlere bak',
      'Akoru okurken önce kökü bul, sonra notaların yanındaki işaretlere bak: ♯ notayı yarım ses tizleştirir, ♭ yarım ses pesleştirir.',
      art('treble', ['A4 C#5 E5', { label: 'La Majör' }], ['F#4 A4 C#5', { label: 'Fa♯ Minör' }]),
    ),
  ],
  steps: [
    step({ ask: ['quality'], chords: ['D', 'Dm', 'A', 'Am', 'C', 'Cm', 'E', 'Em', 'G', 'Gm'], staff: T, count: 4 }),
    step({ ask: ['name'], chords: ['D', 'Dm', 'A', 'Am', 'Cm', 'Bb', 'F#m', 'E', 'Gm'], staff: T, count: 4 }),
  ],
})

const L1_5 = readingLesson('read-1-5', 'Seviye 1 Sınavı', 'Kök, renk ve ad: sol anahtarında üç sesli akorlar', {
  cards: [card('Sınav', 'On soru: akorun adı, kökü, rengi ve notaların yeri. Önce kökü bul, sonra rengini oku.')],
  shuffle: true,
  steps: [
    step({ ask: ['name'], chords: COLOURED, staff: T, count: 4 }),
    step({ ask: ['root'], chords: COLOURED, staff: T, count: 1 }),
    step({ ask: ['root'], chords: WHITE, staff: T, count: 1, byKey: true }),
    step({ ask: ['quality'], chords: COLOURED, staff: T, count: 2 }),
    step({ ask: ['parts'], chords: WHITE, staff: T, count: 1 }),
    step({ ask: ['picture'], chords: ['C', 'F', 'G', 'Am', 'Dm', 'D'], staff: T, count: 1 }),
  ],
})

// ---- Level 2: Fa anahtarı ve iki porte ---------------------------------------------------

const L2_1 = readingLesson('read-2-1', 'Fa Anahtarında Akorlar', 'Sol elin portesinde kardan adamlar', {
  cards: [
    card(
      'Fa anahtarı',
      'Fa anahtarının iki noktası arasındaki çizgi Fa’dır. Çizgiler aşağıdan yukarı Sol, Si, Re, Fa, La; aralıklar La, Do, Mi, Sol.',
      { kind: 'staff', bass: true, notes: [43, 47, 50, 53, 57], names: true },
    ),
    card(
      'Aynı kardan adam',
      'Fa anahtarında da akorlar kardan adamdır, kök en alttadır. Yalnız çizgilerin ve aralıkların adları başka: en alt çizgi Sol, en alt aralık La.',
      art(
        'bass',
        ['C3 E3 G3', { marks: ['snowman'], label: 'Do Majör' }],
        ['G2 B2 D3', { marks: ['root'], label: 'Sol Majör' }],
      ),
    ),
  ],
  steps: [
    step({ ask: ['name'], chords: [...WHITE, 'D', 'A'], staff: B, count: 5 }),
    step({ ask: ['root'], chords: [...WHITE, 'D', 'A'], staff: B, count: 1 }),
    step({ ask: ['root'], chords: ['C', 'F', 'G', 'Am'], staff: B, count: 1, byKey: true }),
    step({ ask: ['quality'], chords: WHITE, staff: B, count: 1 }),
  ],
})

const L2_2 = readingLesson('read-2-2', 'Büyük Porte: Kökü Sol El Verir', 'Sol el kökü, sağ el akoru çalar', {
  cards: [
    card(
      'İki porte',
      'Piyano notası iki portede yazılır: üstte sağ el (sol anahtarı), altta sol el (fa anahtarı). Soldaki kıvrık ayraç, akolad, ikisini birleştirir: birlikte okunur.',
      art('grand', ['C3 E4 G4 C5', { label: 'Do Majör' }]),
    ),
    card(
      'Kökü sol el verir',
      'Çok sık görülen bir yazım: sol el akorun kökünü çalar, sağ el akorun notalarını. Sağ el notaları başka bir sırayla dizebilir, sol el kökü oktavla çalabilir; adı sol elin notası söyler.',
      art(
        'grand',
        ['F2 F3 A4 C5 F5', { label: 'Fa Majör', caption: 'sol el: Fa' }],
        ['A2 C4 E4 A4', { label: 'La Minör', caption: 'sol el: La' }],
      ),
    ),
  ],
  steps: [
    step({ ask: ['bass'], chords: WHITE, staff: G, count: 2 }),
    step({ ask: ['name'], chords: [...WHITE, 'D', 'Bb'], staff: G, count: 5 }),
    step({ ask: ['root'], chords: ['C', 'F', 'G', 'Am'], staff: G, count: 1, byKey: true }),
  ],
})

const L2_3 = readingLesson('read-2-3', 'Seviye 2 Sınavı', 'Fa anahtarı ve iki porte', {
  cards: [card('Sınav', 'On soru: fa anahtarında ve iki portede akorlar. İki portede önce sol elin notasına bak.')],
  shuffle: true,
  steps: [
    step({ ask: ['name'], chords: COLOURED, staff: B, count: 3 }),
    step({ ask: ['name'], chords: COLOURED, staff: G, count: 3 }),
    step({ ask: ['quality'], chords: COLOURED, staff: B, count: 1 }),
    step({ ask: ['root'], chords: WHITE, staff: G, count: 1, byKey: true }),
    step({ ask: ['picture'], chords: WHITE, staff: B, count: 1 }),
    step({ ask: ['bass'], chords: COLOURED, staff: G, count: 1 }),
  ],
})

// ---- Level 3: Çevrimler ----------------------------------------------------------------

const POSITIONS = art(
  'treble',
  ['C4 E4 G4', { label: 'Kök durum' }],
  ['E4 G4 C5', { label: '1. çevrim' }],
  ['G4 C5 E5', { label: '2. çevrim' }],
)

const GAPS = art(
  'treble',
  ['E4 G4 C5', { marks: ['gap', 'root'], label: '1. çevrim', caption: 'boşluk üstte' }],
  ['G4 C5 E5', { marks: ['gap', 'root'], label: '2. çevrim', caption: 'boşluk altta' }],
)

const L3_1 = readingLesson('read-3-1', 'Aynı Akorun Üç Hali', 'Çevrimler ve boşluk kuralı', {
  cards: [
    card(
      'Çevrim',
      'Do-Mi-Sol’ün en alttaki Do’sunu bir oktav yukarı taşı: Mi-Sol-Do. Notalar aynı, akor yine Do Majör; ama artık kardan adam değil. Buna çevrim denir. Bir kez daha taşırsan Sol-Do-Mi olur.',
      POSITIONS,
    ),
    card(
      'Boşluk',
      'Çevrimde iki nota arasında bir boşluk açılır: aralarından iki nota atlanır (dörtlü). Boşluk üstteyse 1. çevrim, alttaysa 2. çevrim. Kök durumda boşluk yoktur.',
      GAPS,
    ),
    card(
      'En alttaki nota',
      'Çevrimi en alttaki nota da söyler: kök altta ise kök durum, üçlü altta ise 1. çevrim, beşli altta ise 2. çevrim.',
      art(
        'treble',
        ['C4 E4 G4', { marks: ['bass'], caption: 'Do: kök' }],
        ['E4 G4 C5', { marks: ['bass'], caption: 'Mi: üçlü' }],
        ['G4 C5 E5', { marks: ['bass'], caption: 'Sol: beşli' }],
      ),
    ),
  ],
  steps: [
    step({ ask: ['gap'], chords: WHITE, inversions: [1, 2, 0], staff: T, count: 3 }),
    step({ ask: ['inversion'], chords: WHITE, inversions: [0, 1, 2], staff: T, count: 4 }),
    step({ ask: ['shape'], chords: WHITE, inversions: [1, 2], staff: T, count: 1 }),
  ],
})

const L3_2 = readingLesson('read-3-2', 'Kökü Bul: Boşluğun Üstündeki Nota', 'Çevrimdeki akorun adını oku', {
  cards: [
    card(
      'Kök boşluğun üstünde',
      'Çevrimde kök, boşluğun hemen üstündeki notadır. Mi-Sol-Do’da boşluk Sol ile Do arasında: kök Do. Sol-Do-Mi’de de boşluk Sol ile Do arasında: kök yine Do.',
      GAPS,
    ),
    card(
      'Tuzak: en alttaki nota kök değil',
      'Mi-Sol-Do’yu “Mi Minör” diye okumak en sık yapılan hatadır. En alttaki notadan önce boşluğa bak.',
      art('treble', ['E4 G4 C5', { marks: ['gap', 'root'], label: 'Do Majör', caption: 'Mi Minör değil' }]),
    ),
  ],
  steps: [
    step({ ask: ['root'], chords: [...WHITE, 'D', 'A'], inversions: [1, 2], staff: T, count: 3 }),
    step({ ask: ['root'], chords: ['C', 'F', 'G', 'Am'], inversions: [1, 2], staff: T, count: 1, byKey: true }),
    step({ ask: ['name'], chords: [...WHITE, 'D', 'A', 'Bb', 'E'], inversions: [1, 2], staff: T, count: 4 }),
  ],
})

const L3_3 = readingLesson('read-3-3', 'Akor Sembolleri', 'C, Am, G7, C/E: harfle yazılan akorlar', {
  cards: [
    card(
      'Harfli adlar',
      'Pop ve caz notalarında akorlar harfle yazılır: C Do, D Re, E Mi, F Fa, G Sol, A La, B Si. Yalnız harf majör demektir; yanına küçük m gelirse minör: Am, La Minör. 7 yedili demektir: G7, Sol yedili (yedilileri Seviye 6’da okuyacağız).',
      art('treble', ['C4 E4 G4', { label: 'C' }], ['A4 C5 E5', { label: 'Am' }], ['G4 B4 D5 F5', { label: 'G7' }]),
    ),
    card(
      'Eğik çizgi: en alttaki nota',
      'C/E, “Do Majör, en altta Mi” demektir. Eğik çizginin sağındaki harf en alttaki notadır; çevrimi o söyler. C/G: Do Majör, 2. çevrim.',
      art('treble', ['C4 E4 G4', { label: 'C' }], ['E4 G4 C5', { label: 'C/E' }], ['G4 C5 E5', { label: 'C/G' }]),
    ),
    card(
      '♯ ve ♭ de yazılır',
      'F♯m, Fa♯ Minör; B♭, Si♭ Majör; E♭/G, Mi♭ Majör, en altta Sol.',
      art(
        'treble',
        ['F#4 A4 C#5', { label: 'F♯m' }],
        ['Bb4 D5 F5', { label: 'B♭' }],
        ['G4 Bb4 Eb5', { label: 'E♭/G' }],
      ),
    ),
  ],
  steps: [
    step({ ask: ['symbol'], chords: COLOURED, inversions: [0, 1, 2], staff: T, count: 5 }),
    step({ ask: ['picture'], chords: WHITE, inversions: [0, 1, 2], staff: T, count: 2, bySymbol: true }),
    step({ ask: ['name'], chords: COLOURED, inversions: [1, 2], staff: T, count: 1 }),
  ],
})

const CHOPIN = 'chopin-28-20'

const L3_4 = readingLesson('read-3-4', 'Fa Anahtarında ve İki Elde Çevrimler', 'En alttaki nota sol elde: Chopin', {
  cards: [
    card(
      'Fa anahtarında aynı kural',
      'Fa anahtarında da boşluğa bak: boşluk üstteyse 1. çevrim, alttaysa 2. çevrim; kök boşluğun hemen üstündedir.',
      art(
        'bass',
        ['C3 E3 G3', { label: 'C' }],
        ['E3 G3 C4', { marks: ['gap'], label: 'C/E' }],
        ['G2 C3 E3', { marks: ['gap'], label: 'C/G' }],
      ),
    ),
    card(
      'İki elde: en alttaki nota sol elde',
      'İki portede akorun en alttaki notası sol eldedir. Sağ el ne çalarsa çalsın, çevrimi sol elin notası söyler.',
      art('grand', ['E3 G4 C5 E5', { marks: ['bass'], label: 'C/E', caption: 'sol el: Mi' }]),
    ),
    card(
      'Donanım',
      'Bir parçanın başında, anahtarın yanında duran diyezler ya da bemoller bütün parça boyunca geçerlidir. Do minörde üç bemol var: Si♭, Mi♭, La♭. Bu notaların yanında işaret yazmasa da bemollü okunur.',
      { kind: 'staff', keySig: -3, notes: [] },
    ),
    card(
      'Chopin: Do Minör Prelüd',
      'Chopin’in Do Minör Prelüdü (Op. 28 No. 20, Op. eser numarası demek) her vuruşta bir akor çalar. İlk akorda sağ el Sol-Do-Mi♭-Sol, yani tek başına 2. çevrim gibi görünür. Ama en alttaki nota sol eldeki Do: akor kök durumda, Do Minör (Cm).',
      score(CHOPIN, [0, 0], { mark: { bar: 0, from: 0, to: 1 } }),
    ),
  ],
  steps: [
    step({ ask: ['inversion'], chords: WHITE, inversions: [0, 1, 2], staff: B, count: 2 }),
    step({ ask: ['name'], chords: [...WHITE, 'D', 'Bb'], inversions: [1, 2], staff: G, count: 2 }),
    step({ ask: ['symbol'], chords: ['C', 'F', 'G', 'Am', 'Dm'], inversions: [1, 2], staff: B, count: 1 }),
    excerpt({
      piece: CHOPIN,
      bars: [0, 0],
      bar: 0,
      beats: [3, 4],
      chord: 'Cm',
      ask: 'name',
      hint: 'En alttaki nota sol elde: Do.',
    }),
    excerpt({
      piece: CHOPIN,
      bars: [1, 1],
      bar: 1,
      beats: [0, 1],
      chord: 'Ab',
      ask: 'name',
      hint: 'Donanımı unutma: La♭ ve Mi♭.',
    }),
    excerpt({
      piece: CHOPIN,
      bars: [1, 1],
      bar: 1,
      beats: [1, 2],
      chord: 'Db',
      ask: 'name',
      hint: 'En alttaki nota sol elde: Re♭.',
    }),
  ],
})

const CANDEUR = 'burgmuller-100-1'
const ARABESQUE = 'burgmuller-100-2'

const L3_5 = readingLesson('read-3-5', 'Eserden: Burgmüller’in Sol Eli', 'Saflık ve Arabesk: sol elin çevrimleri', {
  cards: [
    card(
      'Saflık',
      'Burgmüller’in “Saflık” etüdünde (Op. 100 No. 1) sağ el ezgiyi çalar, sol el her ölçüde bir akoru tutar. Çevrimler eli az oynatır: Do Majör’den Fa Majör’e geçerken alttaki Do yerinde kalır.',
      score(CANDEUR, [0, 1], { staves: [1], labels: { 0: 'C', 1: 'F/C' } }),
    ),
    card(
      'Arabesk',
      '“Arabesk”te (Op. 100 No. 2) sol el kısa, kesik akorlar vurur; sağ el hızlı notalarla aralarından geçer. Parça La Minör akoruyla başlar.',
      score(ARABESQUE, [0, 1], { staves: [1], labels: { 0: 'Am' } }),
    ),
  ],
  steps: [
    excerpt({ piece: CANDEUR, bars: [0, 0], bar: 0, staves: [1], chord: 'C', ask: 'name' }),
    excerpt({ piece: CANDEUR, bars: [0, 1], bar: 1, staves: [1], chord: 'F/C', ask: 'symbol', labels: { 0: 'C' } }),
    excerpt({ piece: ARABESQUE, bars: [2, 2], bar: 2, staves: [1], chord: 'Am', ask: 'name' }),
    excerpt({ piece: ARABESQUE, bars: [3, 4], bar: 4, staves: [1], chord: 'Dm/A', ask: 'symbol', labels: { 3: 'Am' } }),
    excerpt({ piece: ARABESQUE, bars: [6, 6], bar: 6, staves: [1], chord: 'C/G', ask: 'inversion' }),
    step({ ask: ['name'], chords: ['C', 'F', 'G', 'Am', 'Dm'], inversions: [1, 2], staff: B, count: 3 }),
  ],
})

const L3_6 = readingLesson('read-3-6', 'Seviye 3 Sınavı', 'Çevrimler, semboller, iki el', {
  cards: [card('Sınav', 'On soru: çevrimler, semboller ve iki el. Boşluğu bul, en alttaki notaya bak.')],
  shuffle: true,
  steps: [
    step({ ask: ['name'], chords: COLOURED, inversions: [1, 2], staff: T, count: 3 }),
    step({ ask: ['inversion'], chords: WHITE, inversions: [0, 1, 2], staff: B, count: 2 }),
    step({ ask: ['symbol'], chords: COLOURED, inversions: [0, 1, 2], staff: ['treble', 'bass'], count: 2 }),
    step({ ask: ['root'], chords: WHITE, inversions: [1, 2], staff: G, count: 1, byKey: true }),
    step({ ask: ['gap'], chords: WHITE, inversions: [0, 1, 2], staff: T, count: 1 }),
    excerpt({ piece: ARABESQUE, bars: [6, 6], bar: 6, staves: [1], chord: 'C/G', ask: 'symbol' }),
  ],
})

// ---- Level 4: Kırık akorlar ve arpejler ---------------------------------------------------

const L4_1 = readingLesson('read-4-1', 'Topla ve Üst Üste Koy', 'Kırık akorlar: notaları topla', {
  cards: [
    card(
      'Kırık akor',
      'Akorun notaları birlikte değil, sırayla da çalınabilir: buna kırık akor ya da arpej denir. Okurken notaları topla ve kardan adama diz.',
      art('treble', ['C4 E4 G4 C5', { broken: true, collapse: true, label: 'Do Majör' }]),
    ),
    card(
      'Tekrarlar sayılmaz',
      'Arpejde bir nota iki kez, hatta başka oktavda gelebilir. Her adı bir kez say: Sol-Si-Re-Sol-Re-Si’de üç farklı nota var, Sol Majör.',
      art('treble', ['G4 B4 D5 G5 D5 B4', { broken: true, collapse: true, label: 'Sol Majör' }]),
    ),
  ],
  steps: [
    step({ ask: ['name'], chords: [...WHITE, 'D', 'A'], staff: ['treble', 'bass'], shapes: ['up'], count: 5 }),
    step({ ask: ['root'], chords: WHITE, staff: T, shapes: ['up', 'down'], count: 1 }),
    step({ ask: ['root'], chords: ['C', 'F', 'G', 'Am'], staff: B, shapes: ['up'], count: 1, byKey: true }),
    step({ ask: ['count'], chords: ['C', 'F', 'G', 'Am'], staff: T, shapes: ['wave'], count: 1 }),
  ],
})

const L4_2 = readingLesson('read-4-2', 'Yön ve Şekil', 'Yukarı, aşağı, dalga, atlayarak, iki oktav', {
  cards: [
    card(
      'Yukarı, aşağı, dalga',
      'Arpej yukarı çıkabilir, aşağı inebilir ya da önce çıkıp sonra inebilir (dalga). Yönü ne olursa olsun akor aynıdır.',
      art(
        'treble',
        ['C4 E4 G4 C5', { broken: true, label: 'Yukarı' }],
        ['C5 G4 E4 C4', { broken: true, label: 'Aşağı' }],
        ['C4 E4 G4 C5 G4 E4', { broken: true, label: 'Dalga' }],
      ),
    ),
    card(
      'Atlayarak ve geniş',
      'Notalar komşusuna değil, atlayarak da gidebilir: alt, üst, orta, üst. Geniş arpejde kök, beşli ve bir oktav üstteki kök (1-5-8) eli açar; üçlü en üste gelir.',
      art(
        'treble',
        ['C4 G4 E4 G4', { broken: true, label: 'Atlayarak' }],
        ['C4 G4 C5 E5', { broken: true, label: 'Geniş' }],
      ),
    ),
    card(
      'İki oktav',
      'Uzun arpejler iki porteye yayılır: sol elde başlar, sağ elde sürer. Yine topla: kaç oktav olursa olsun Do-Mi-Sol, Do Majör.',
      art('grand', ['C3 E3 G3 C4 E4 G4 C5', { broken: true, collapse: true, label: 'Do Majör' }]),
    ),
  ],
  steps: [
    step({ ask: ['direction'], chords: WHITE, staff: T, shapes: ['up', 'down', 'wave', 'leap'], count: 4 }),
    step({
      ask: ['name'],
      chords: [...WHITE, 'D', 'Bb'],
      staff: ['treble', 'bass'],
      shapes: ['down', 'wave', 'leap', 'open'],
      count: 3,
    }),
    step({ ask: ['name'], chords: ['C', 'F', 'G', 'Am'], staff: G, shapes: ['two'], count: 1 }),
  ],
})

const L4_3 = readingLesson('read-4-3', 'Çevrimli Arpejler', 'En alttaki nota çevrimi söyler', {
  cards: [
    card(
      'En alttaki nota yine çevrimi söyler',
      'Arpej Mi’den başlıyorsa ve en alttaki nota Mi ise akor 1. çevrimdedir: C/E. Arpej aşağı iniyorsa en alttaki nota en son çalınandır: ilk çalınana değil, en alttakine bak.',
      art(
        'treble',
        ['E4 G4 C5 E5', { broken: true, marks: ['bass'], label: 'C/E' }],
        ['E5 C5 G4 E4', { broken: true, marks: ['bass'], label: 'C/E' }],
      ),
    ),
  ],
  steps: [
    step({
      ask: ['inversion'],
      chords: WHITE,
      inversions: [0, 1, 2],
      staff: ['treble', 'bass'],
      shapes: ['up', 'down'],
      count: 4,
    }),
    step({
      ask: ['name'],
      chords: [...WHITE, 'D', 'A'],
      inversions: [1, 2],
      staff: T,
      shapes: ['up', 'wave'],
      count: 3,
    }),
    step({ ask: ['symbol'], chords: ['C', 'F', 'G', 'Am'], inversions: [1, 2], staff: T, shapes: ['up'], count: 1 }),
  ],
})

const ELISE = 'beethoven-woo59'

const L4_4 = readingLesson('read-4-4', 'İki Ele Bölünen Arpej', 'Für Elise: sol el başlar, sağ el bitirir', {
  cards: [
    card(
      'Für Elise',
      'Beethoven’ın Für Elise’inde (Elise İçin) sol el La-Mi-La çalar, sağ el Do-Mi-La ile sürdürür. Notalar iki ele dağılmış olsa da yol aynı: topla, üst üste koy. La-Do-Mi: La Minör.',
      score(ELISE, [2, 3], { mark: { bar: 2 } }),
    ),
    card(
      'Sonra Mi Majör',
      'Bir sonraki ölçüde sol el Mi-Mi-Sol♯, sağ el Mi-Sol♯-Si çalar: Mi-Sol♯-Si, Mi Majör. Sol♯’ın diyezini unutma: La minörde yazılan parçalarda çok sık görülür.',
      score(ELISE, [2, 3], { mark: { bar: 3 }, labels: { 2: 'Am' } }),
    ),
  ],
  steps: [
    step({ ask: ['name'], chords: ['Am', 'C', 'G', 'E', 'F', 'Dm', 'D', 'Em'], staff: G, shapes: ['split'], count: 4 }),
    excerpt({ piece: ELISE, bars: [10, 11], bar: 11, chord: 'E', ask: 'symbol', labels: { 10: 'Am' } }),
    excerpt({ piece: ELISE, bars: [17, 18], bar: 17, beats: [0, 0.75], chord: 'C', ask: 'name' }),
    excerpt({ piece: ELISE, bars: [17, 18], bar: 18, beats: [0, 0.75], chord: 'G', ask: 'name', labels: { 17: 'C' } }),
    excerpt({ piece: ELISE, bars: [18, 19], bar: 19, beats: [0, 0.75], chord: 'Am', ask: 'name', labels: { 18: 'G' } }),
  ],
})

const BACH = 'bach-bwv846'
const PLAINTE = 'burgmuller-100-16'

const L4_5 = readingLesson('read-4-5', 'Eserden: Bach’ın Prelüdü', 'Do Majör Prelüd ve Tatlı Yakınma', {
  cards: [
    card(
      'Bach: Do Majör Prelüd',
      'Bach’ın İyi Düzenlenmiş Klavye’sinin ilk prelüdünde (BWV 846: Bach eserleri kataloğunda 846 numara) her ölçü tek bir akordur. Akorun beş notası aynı figürle iki kez çalınır: sol elde iki uzun nota, sağ elde üç notalık bir dalga.',
      score(BACH, [0, 0], { mark: { bar: 0 } }),
    ),
    card(
      'Ölçünün ilk notası bastır',
      'Her ölçünün ilk notası en alttaki notadır; çevrimi o söyler. Birinci ölçü Do-Mi-Sol-Do-Mi: Do Majör, kök durum. İkinci ölçüde dört farklı nota var (Do, Re, Fa, La): bu bir yedili akor, Seviye 6’da okuyacağız.',
      score(BACH, [0, 1], { mark: { bar: 1 }, labels: { 0: 'C' } }),
    ),
    card(
      'Tatlı Yakınma',
      'Burgmüller’in “Tatlı Yakınma”sında (Op. 100 No. 16) sol el akoru dalga gibi çalar: Sol-Si♭-Sol-Si♭-Re… Donanımdaki iki bemol (Si♭, Mi♭) bu notalara da geçerli.',
      score(PLAINTE, [0, 0], { staves: [1] }),
    ),
  ],
  steps: [
    excerpt({ piece: BACH, bars: [3, 3], bar: 3, chord: 'C', ask: 'name' }),
    excerpt({ piece: BACH, bars: [4, 4], bar: 4, chord: 'Am/C', ask: 'symbol' }),
    excerpt({ piece: BACH, bars: [6, 6], bar: 6, chord: 'G/B', ask: 'inversion' }),
    excerpt({ piece: BACH, bars: [10, 10], bar: 10, chord: 'G', ask: 'name' }),
    excerpt({ piece: BACH, bars: [2, 2], bar: 2, chord: 'G7/B', ask: 'count', hint: 'Her adı bir kez say.' }),
    excerpt({ piece: PLAINTE, bars: [0, 0], bar: 0, staves: [1], chord: 'Gm', ask: 'name' }),
    excerpt({ piece: PLAINTE, bars: [2, 2], bar: 2, staves: [1], chord: 'Cm', ask: 'name' }),
    step({
      ask: ['name'],
      chords: ['C', 'Am', 'G', 'F', 'Dm'],
      inversions: [0, 1],
      staff: T,
      shapes: ['leap', 'up'],
      count: 1,
    }),
  ],
})

const L4_6 = readingLesson('read-4-6', 'Seviye 4 Sınavı', 'Arpejler, yön, çevrim, eserler', {
  cards: [card('Sınav', 'On soru: arpejler ve iki ele bölünen akorlar. Topla, tekrarları at, en alttaki notaya bak.')],
  shuffle: true,
  steps: [
    step({
      ask: ['name'],
      chords: COLOURED,
      inversions: [0, 1, 2],
      staff: ['treble', 'bass'],
      shapes: ['up', 'down', 'wave', 'leap'],
      count: 3,
    }),
    step({ ask: ['name'], chords: ['Am', 'C', 'G', 'E', 'F', 'Dm'], staff: G, shapes: ['split'], count: 1 }),
    step({ ask: ['direction'], chords: WHITE, staff: T, shapes: ['up', 'down', 'wave', 'leap'], count: 1 }),
    step({
      ask: ['inversion'],
      chords: WHITE,
      inversions: [0, 1, 2],
      staff: ['treble', 'bass'],
      shapes: ['up', 'down'],
      count: 2,
    }),
    step({ ask: ['symbol'], chords: WHITE, inversions: [1, 2], staff: T, shapes: ['up'], count: 1 }),
    excerpt({ piece: ELISE, bars: [2, 3], bar: 3, chord: 'E', ask: 'name', labels: { 2: 'Am' } }),
    excerpt({ piece: BACH, bars: [4, 4], bar: 4, chord: 'Am/C', ask: 'name' }),
  ],
})

// ---- The levels ------------------------------------------------------------------------

export interface ReadingLevel {
  level: number
  title: string
  text: string
  lessons: NoteLesson[]
  /** Akor Postası: the level's round, opened by its last lesson (not needed to finish the level). */
  post?: NoteLesson
}

// ---- Akor Postası: a round at each level's end ---------------------------------------------

/** What each level's envelopes carry. */
const POST_TEXTS: Record<number, string> = {
  1: 'Zarftaki akorun adını oku, doğru posta kutusuna at',
  2: 'Fa anahtarı ve iki porte; altın zarflarda Burgmüller ve Chopin',
  3: 'Sembollerle çevrimler: C/E mi, C/G mi?',
  4: 'Kırık akorlar ve arpejler; altın zarflarda Bach ve Für Elise',
  5: 'Eşlik kalıplarında akor; altın zarflarda Joplin ve Çaykovski',
  6: 'Yedili akorlar ve çevrimleri; altın zarflarda Bach ve Beethoven',
  7: 'Tonda dereceler: I, IV, V, vi…',
  8: 'Dört ölçülük akor ilerlemeleri',
  9: 'Renkli akorların sembolleri: Csus4 mü, Csus2 mi, C6 mı?',
  10: 'Çevrimli semboller; altın zarflarda Bach, Chopin, Satie ve Ay Işığı',
}

/** Akor Postası's round for a level: fifteen envelopes, three hearts. */
export function postLesson(level: number): NoteLesson | undefined {
  const text = POST_TEXTS[level]
  if (!text) return undefined
  // A game, not a quiz: no cards or question steps (the deck is in postDecks.ts, loaded with the game).
  return readingLesson(
    `read-${level}-post`,
    `Akor Postası ${level}`,
    text,
    { cards: [], steps: [] },
    {
      kind: 'post',
      post: { level },
      reading: undefined,
    },
  )
}

export const READING_LEVELS: ReadingLevel[] = [
  {
    level: 1,
    title: 'Üç Sesli Akor',
    text: 'Sol anahtarında kardan adamlar: kök, renk, ad',
    lessons: [L1_1, L1_2, L1_3, L1_4, L1_5],
  },
  {
    level: 2,
    title: 'Fa Anahtarı ve İki Porte',
    text: 'Sol elin akorları; kökü sol el verir',
    lessons: [L2_1, L2_2, L2_3],
  },
  {
    level: 3,
    title: 'Çevrimler',
    text: 'Boşluk kuralı, en alttaki nota, akor sembolleri',
    lessons: [L3_1, L3_2, L3_3, L3_4, L3_5, L3_6],
  },
  {
    level: 4,
    title: 'Kırık Akorlar ve Arpejler',
    text: 'Topla ve üst üste koy: Für Elise, Bach',
    lessons: [L4_1, L4_2, L4_3, L4_4, L4_5, L4_6],
  },
  ...HARMONY_LEVELS,
  COLOUR_LEVEL,
  MASTER_LEVEL,
].map((l) => ({ ...l, post: postLesson(l.level) }))

export const READING_LESSONS: NoteLesson[] = READING_LEVELS.flatMap((l) => l.lessons)

/** The levels' Akor Postası rounds. */
export const READING_POSTS: NoteLesson[] = READING_LEVELS.flatMap((l) => (l.post ? [l.post] : []))

/**
 * A level's first lesson opens with a star anywhere in the level before it (the first level is always
 * open); the next lessons open in order, and a lesson whose later neighbours have stars stays open.
 */
export function readingOpen(lessonId: string, bestStars: (id: string) => number): boolean {
  const starred = (ls: NoteLesson[]) => ls.some((l) => bestStars(l.id) >= 1)
  for (const [n, level] of READING_LEVELS.entries()) {
    // The post round opens with the level's last lesson.
    if (level.post?.id === lessonId) return starred(level.lessons.slice(-1)) || starred([level.post])
    const i = level.lessons.findIndex((l) => l.id === lessonId)
    if (i < 0) continue
    if (i === 0) return n === 0 || starred(READING_LEVELS[n - 1].lessons) || starred(level.lessons)
    return starred(level.lessons.slice(i - 1))
  }
  return false
}

/** Levels with every lesson starred. */
export const readingLevelsDone = (bestStars: (id: string) => number): number[] =>
  READING_LEVELS.filter((l) => l.lessons.every((x) => bestStars(x.id) >= 1)).map((l) => l.level)

// ---- Bridge lessons in the chords unit ----------------------------------------------------

const bridge = { bridge: true } as const

/** Before "Majör Üçlüler". */
export const BRIDGE_SEE_CHORD = readingLesson(
  'chord-read-1',
  'Akoru Görerek Tanı',
  'Çalmadan önce oku: kardan adam ve kök',
  {
    cards: [
      card(
        'Kardan adam',
        'Üç sesli akor üç notadır: birer nota atlayarak üst üste, ya hep çizgide ya hep aralıkta. En alttaki nota köktür, akora adını verir.',
        art(
          'treble',
          ['C4 E4 G4', { marks: ['root'], label: 'Do Majör' }],
          ['F4 A4 C5', { marks: ['root'], label: 'Fa Majör' }],
          ['G4 B4 D5', { marks: ['root'], label: 'Sol Majör' }],
        ),
      ),
      card(
        'Önce oku, sonra çal',
        'Sıradaki derste bu akorları çalacaksın. Önce portede tanıyalım: kökü bul, adını söyle. Daha fazlası Akor Okuma Atölyesi’nde.',
      ),
    ],
    steps: [
      step({ ask: ['name'], chords: ['C', 'F', 'G'], staff: T, count: 4, distract: 'root' }),
      step({ ask: ['root'], chords: ['C', 'F', 'G'], staff: T, count: 1, byKey: true }),
      step({ ask: ['picture'], chords: ['C', 'F', 'G'], staff: T, count: 1, distract: 'root' }),
    ],
  },
  bridge,
)

/** Before "Akor Çevrimleri". */
export const BRIDGE_SEE_INVERSION = readingLesson(
  'chord-read-2',
  'Çevrimi Görerek Tanı',
  'Boşluk kuralı: kök boşluğun üstünde',
  {
    cards: [
      card(
        'Çevrim ve boşluk',
        'Do-Mi-Sol başka sırayla da dizilebilir: Mi-Sol-Do (1. çevrim), Sol-Do-Mi (2. çevrim). Çevrimde bir boşluk açılır; kök, boşluğun hemen üstündeki notadır.',
        GAPS,
      ),
      card(
        'En alttaki nota',
        'Kök altta ise kök durum, üçlü altta ise 1. çevrim, beşli altta ise 2. çevrim. Sıradaki derste çevrimleri çalacaksın.',
        POSITIONS,
      ),
    ],
    steps: [
      step({ ask: ['inversion'], chords: ['C', 'F', 'G', 'Am'], inversions: [0, 1, 2], staff: T, count: 3 }),
      step({ ask: ['gap'], chords: ['C', 'F', 'G', 'Am'], inversions: [1, 2], staff: T, count: 1 }),
      step({ ask: ['name'], chords: ['C', 'F', 'G', 'Am', 'Dm', 'Em'], inversions: [1, 2], staff: T, count: 2 }),
    ],
  },
  bridge,
)

/** Before "Arpejler". */
export const BRIDGE_GATHER = readingLesson(
  'chord-read-3',
  'Arpeji Topla',
  'Sırayla çalınan notalardan akoru oku',
  {
    cards: [
      card(
        'Arpej',
        'Arpejde akorun notaları sırayla çalınır. Okurken topla, tekrarları at, kardan adama diz: Do-Mi-Sol-Do, Do Majör. Sıradaki derste arpejleri çalacaksın.',
        art('treble', ['C4 E4 G4 C5', { broken: true, collapse: true, label: 'Do Majör' }]),
      ),
    ],
    steps: [
      step({
        ask: ['name'],
        chords: ['C', 'F', 'G', 'Am', 'Dm', 'Em'],
        staff: T,
        shapes: ['up', 'down', 'wave'],
        count: 4,
      }),
      step({ ask: ['direction'], chords: ['C', 'F', 'G', 'Am'], staff: T, shapes: ['up', 'down', 'wave'], count: 1 }),
      step({ ask: ['root'], chords: ['C', 'F', 'G', 'Am'], staff: T, shapes: ['up'], count: 1 }),
    ],
  },
  bridge,
)
