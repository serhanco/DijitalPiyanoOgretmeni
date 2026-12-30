// Levels 5–8 of the Akor Okuma Atölyesi: the accompaniment patterns pieces
// are written in, seventh chords, keys with their degrees and cadences, and
// the progressions everyone plays. Each lesson mixes bars of real pieces
// (their answer keys checked against the score data by the tests) with
// short examples written by rule in every key (`patterns.ts`): "Beyer
// style", a new one each time. Data only, like `lessons.ts`.

import { art, card, excerpt, figure, figureArt, numeralsAbove, readingLesson, score, step } from './kit'
import type { PatternId } from './patterns'
import type { ReadStaff } from './voicing'

const T: ReadStaff[] = ['treble']
const B: ReadStaff[] = ['bass']
const TB: ReadStaff[] = ['treble', 'bass']

const MORNING = 'tchaikovsky-39-1'
const ARABESQUE = 'burgmuller-100-2'
const PLAINTE = 'burgmuller-100-16'
const ELISE = 'beethoven-woo59'
const BACH = 'bach-bwv846'
const LUTE = 'bach-bwv999'
const SATIE = 'satie-gymnopedie-1'
const JOPLIN = 'joplin-entertainer'
const PATHETIQUE = 'beethoven-13-2'
const PRELUDE_4 = 'chopin-28-4'
const PRELUDE_6 = 'chopin-28-6'
const PRELUDE_7 = 'chopin-28-7'
const PRELUDE_20 = 'chopin-28-20'

/** Keys with up to two accidentals, major and minor. */
const KEYS = ['C', 'G', 'D', 'F', 'Bb', 'Am', 'Em', 'Dm', 'Gm']
/** Major keys up to four sharps and four flats. */
const MAJORS = ['C', 'G', 'D', 'A', 'E', 'F', 'Bb', 'Eb', 'Ab']
const MINORS = ['Am', 'Em', 'Bm', 'F#m', 'C#m', 'Dm', 'Gm', 'Cm', 'Fm']
const ALL_PATTERNS: PatternId[] = [
  'block',
  'repeated',
  'umpa',
  'waltz',
  'ragtime',
  'alberti',
  'broken',
  'open',
  'bach',
  'pedal',
]
const SEVENTHS = ['G7', 'D7', 'A7', 'E7', 'C7', 'Cmaj7', 'Fmaj7', 'Gmaj7', 'Dm7', 'Am7', 'Em7', 'Bø7', 'B°7']

// ---- Level 5: Eşlik kalıpları --------------------------------------------------------------

const L5_1 = readingLesson('read-5-1', 'Blok ve Tekrarlanan Akorlar', 'Koral gibi: Sabah Duası, Arabesk, Chopin', {
  cards: [
    card(
      'Eşlik kalıbı',
      'Parçaların çoğunda eşlik bir kalıpla çalınır: sol el (bazen sağ el) akoru her ölçüde aynı biçimde çalar. Kalıbı bir kez tanıyınca okumak kolaylaşır: her ölçüde yalnızca akorun değiştiğine bakarsın.',
      figureArt('C', ['I', 'IV', 'V', 'I'], 'block', {}, { labels: { 0: 'C', 1: 'F', 2: 'G', 3: 'C' } }),
    ),
    card(
      'Blok akor',
      'Akorun notaları birlikte basılır, akor akora geçilir: koral ve ilahilerde böyledir. Çaykovski’nin “Sabah Duası”nda her vuruş yeni bir akordur; iki el ikişer nota çalar. Her vuruşun dört notasını birlikte topla.',
      score(MORNING, [0, 1], { labels: { 0: 'G' } }),
    ),
    card(
      'Tekrarlanan akor',
      'Aynı akor vuruş vuruş yeniden basılır: armoni yerinde durur, ritim akar. Burgmüller’in “Arabesk”inde sol el La Minörü kısa ve kopuk (staccato) çalar. Bir kez oku, sonra yalnızca değişip değişmediğine bak.',
      score(ARABESQUE, [0, 1], { staves: [1], labels: { 0: 'Am', 1: 'Am' } }),
    ),
    card(
      'Chopin: her vuruş bir akor',
      'Chopin’in Do Minör Prelüdü’nde (Op. 28 No. 20) iki el birlikte ağır blok akorlar çalar, her vuruşta yeni bir akor. Uzun bir ölçüyü vuruş vuruş oku.',
      score(PRELUDE_20, [0, 0], { mark: { bar: 0, from: 0, to: 1 } }),
    ),
  ],
  steps: [
    figure({ ask: ['pattern'], patterns: ['block', 'repeated'], keys: ['C', 'G', 'F', 'Am', 'Dm'], count: 2 }),
    excerpt({ piece: MORNING, bars: [0, 1], bar: 0, beats: [0, 1], chord: 'G', ask: 'pattern', pattern: 'block' }),
    excerpt({ piece: MORNING, bars: [0, 1], bar: 1, beats: [0, 1], chord: 'C/E', ask: 'name', labels: { 0: 'G' } }),
    excerpt({ piece: MORNING, bars: [2, 2], bar: 2, beats: [2, 3], chord: 'Am/C', ask: 'symbol' }),
    excerpt({ piece: ARABESQUE, bars: [0, 1], bar: 1, staves: [1], chord: 'Am', ask: 'pattern', pattern: 'repeated' }),
    excerpt({ piece: PRELUDE_20, bars: [1, 1], bar: 1, beats: [0, 1], chord: 'Ab', ask: 'name' }),
    excerpt({ piece: PRELUDE_20, bars: [1, 1], bar: 1, beats: [1, 2], chord: 'Db', ask: 'name' }),
    figure({ ask: ['name'], patterns: ['block', 'repeated'], keys: ['C', 'G', 'D', 'F', 'Am', 'Em'], count: 3 }),
  ],
})

const L5_2 = readingLesson('read-5-2', 'Bas ve Akor', 'Um-pa, um-pa-pa, ragtime: Satie, Joplin', {
  cards: [
    card(
      'Um-pa',
      'Sol el önce tek bir bas notası çalar (um), sonra akorun kalanını (pa): marşların ve polkaların sol eli. Bas çoğu zaman köktür; ikinci bas akorun beşlisi olabilir. Bası ve akoru birlikte topla.',
      figureArt('C', ['I', 'V'], 'umpa', {}, { labels: { 0: 'C', 1: 'G' } }),
    ),
    card(
      'Um-pa-pa: vals',
      'Üç vuruşlu ölçüde bas bir kez, akor iki kez: um-pa-pa. Valslerin sol eli budur. Yine bası ve akoru birlikte topla.',
      figureArt('G', ['I', 'IV', 'V', 'I'], 'waltz', {}, { labels: { 0: 'G', 1: 'C', 2: 'D', 3: 'G' } }),
    ),
    card(
      'Satie: Birinci Gymnopédie',
      'Erik Satie’nin Birinci Gymnopédie’sinde sol el bastan akora sıçrar ve akoru tutar: önce Sol, sonra Si-Re-Fa♯. Dört nota birlikte Sol-Si-Re-Fa♯ eder: bir yedili akor (Sol Majör 7), Seviye 6’da okuyacağız. Şimdilik kalıba bak: önce bas, sonra üstünde akor.',
      score(SATIE, [0, 1]),
    ),
    card(
      'Ragtime sol eli',
      'Ragtime’da sol el sekizliklerle sıçrar: aşağıda bas (çoğu kez oktav), yukarıda akor. Scott Joplin’in “Şovmen”inde (The Entertainer) önce Fa oktavı ve La-Do gelir: Fa Majör. Sonra Mi oktavı ve Sol-Do: Do Majör, basta Mi (C/E). Her bası üstündeki akorla birlikte oku.',
      score(JOPLIN, [5, 5], { staves: [1], labels: { 5: 'F · C/E' } }),
    ),
  ],
  steps: [
    figure({ ask: ['pattern'], patterns: ['umpa', 'waltz', 'ragtime'], keys: ['C', 'G', 'F', 'D', 'Am'], count: 3 }),
    figure({
      ask: ['name'],
      patterns: ['umpa', 'waltz', 'ragtime'],
      keys: ['C', 'G', 'F', 'D', 'Am', 'Em', 'Dm'],
      count: 3,
    }),
    excerpt({ piece: SATIE, bars: [0, 1], bar: 1, chord: 'Dmaj7', ask: 'pattern', pattern: 'waltz' }),
    excerpt({
      piece: JOPLIN,
      bars: [4, 5],
      bar: 4,
      staves: [1],
      beats: [0, 1],
      chord: 'C',
      ask: 'pattern',
      pattern: 'ragtime',
    }),
    excerpt({ piece: JOPLIN, bars: [5, 5], bar: 5, staves: [1], beats: [0, 1], chord: 'F', ask: 'name' }),
    excerpt({ piece: JOPLIN, bars: [5, 5], bar: 5, staves: [1], beats: [1, 2], chord: 'C/E', ask: 'symbol' }),
  ],
})

const L5_3 = readingLesson('read-5-3', 'Alberti Bası', 'Alt, üst, orta, üst: klasik sonatların sol eli', {
  cards: [
    card(
      'Alberti bası',
      'Sol el akoru dört notalık bir dönüşle çalar: en alt, en üst, orta, en üst. Adını bu kalıbı çok kullanan İtalyan besteci Domenico Alberti’den (yaklaşık 1710–1740) alır. Haydn’ın, Mozart’ın ve genç Beethoven’ın sonatlarında her sayfada karşına çıkar.',
      figureArt('C', ['I', 'V'], 'alberti', {}, { labels: { 0: 'C', 1: 'G' } }),
    ),
    card(
      'Üç notayı topla',
      'Dört notanın üçü farklıdır; en üstteki iki kez çalınır. Üç notayı topla, kardan adama diz: Do-Sol-Mi-Sol, yani Do-Mi-Sol: Do Majör. En alttaki nota yine çevrimi söyler.',
      art('bass', ['C3 G3 E3 G3', { broken: true, collapse: true, label: 'Do Majör' }]),
    ),
    card(
      'Mozart’ın kolay sonatı',
      'Alberti basının en ünlü örneği Mozart’ın Do Majör Sonatı’dır (Köchel kataloğunda 545 numara, “Sonata facile”: kolay sonat). Sağ el ezgiyi çalarken sol el Do-Sol-Mi-Sol diye döner. Ezgi akorun dışına çıkabilir: akoru sol elden oku. Aşağıdaki örnek o tarzda, kuralla yazıldı.',
      figureArt(
        'C',
        ['I', 'IV', 'V', 'I'],
        'alberti',
        { melody: true },
        { labels: { 0: 'C', 1: 'F', 2: 'G', 3: 'C' } },
      ),
    ),
  ],
  steps: [
    figure({ ask: ['pattern'], patterns: ['alberti', 'broken', 'open'], keys: ['C', 'G', 'F', 'D'], count: 2 }),
    figure({ ask: ['name'], patterns: ['alberti'], keys: ['C', 'G', 'F', 'D', 'Am', 'Dm', 'Em'], count: 4 }),
    step({ ask: ['name'], chords: ['C', 'F', 'G', 'Am', 'Dm', 'D', 'Bb'], staff: B, shapes: ['leap'], count: 1 }),
    figure({ ask: ['name'], patterns: ['alberti'], keys: ['C', 'G', 'F', 'Bb'], melody: true, count: 2 }),
  ],
})

const L5_4 = readingLesson('read-5-4', 'Açık Arpej ve Dalga', 'Für Elise, Tatlı Yakınma, Chopin’in sol eli', {
  cards: [
    card(
      'Açık arpej',
      'Sol el kökten beşliye, oradan bir oktav yukarıdaki üçlüye atlar (1-5-10): el geniş açılır, ses dolgun çıkar. Romantik dönemin eşliğidir. Aralıklar geniş olsa da yol aynı: notaları topla, kardan adama diz.',
      figureArt('C', ['I', 'IV'], 'open', {}, { labels: { 0: 'C', 1: 'F' } }),
    ),
    card(
      'Für Elise’in sol eli',
      'Für Elise’te sol el La-Mi-La çalar: kök, beşli, oktav. Üçlü (Do) sağ elden gelir. Akoru bulmak için iki elin notalarını birlikte topla: La-Do-Mi, La Minör.',
      score(ELISE, [2, 3], { labels: { 2: 'Am', 3: 'E' } }),
    ),
    card(
      'Dalga',
      'Kırık akor yukarı çıkıp aşağı iner, dalga gibi. Burgmüller’in “Tatlı Yakınma”sında sol el Sol-Si♭-Re üzerinde dalgalanır. Kaç kez dönerse dönsün akor aynı: Sol Minör.',
      score(PLAINTE, [0, 0], { staves: [1], labels: { 0: 'Gm' } }),
    ),
    card(
      'Ezgi solda',
      'Bazen arpej ezginin ta kendisidir. Chopin’in Si Minör Prelüdü’nde (Op. 28 No. 6) ezgi sol elde: ilk vuruşta Si-Re-Fa♯-Si, akorun notaları. Sağ el aynı akoru tekrarlar.',
      score(PRELUDE_6, [0, 0], { mark: { bar: 0, from: 0, to: 1 } }),
    ),
  ],
  steps: [
    figure({ ask: ['pattern'], patterns: ['open', 'broken', 'alberti'], keys: ['C', 'G', 'D', 'Am', 'Em'], count: 2 }),
    figure({ ask: ['name'], patterns: ['open', 'broken'], keys: ['C', 'G', 'D', 'F', 'Am', 'Em', 'Dm'], count: 3 }),
    excerpt({ piece: ELISE, bars: [2, 3], bar: 2, chord: 'Am', ask: 'pattern', pattern: 'open' }),
    excerpt({ piece: PLAINTE, bars: [2, 3], bar: 2, staves: [1], chord: 'Cm', ask: 'pattern', pattern: 'broken' }),
    excerpt({ piece: PRELUDE_6, bars: [0, 0], bar: 0, beats: [0, 1], staves: [1], chord: 'Bm', ask: 'name' }),
    excerpt({ piece: PRELUDE_6, bars: [3, 3], bar: 3, beats: [0, 1], chord: 'Bm/D', ask: 'symbol' }),
  ],
})

const L5_5 = readingLesson('read-5-5', 'Bach’ın Prelüd Figürü', 'Bir ölçü, bir akor, iki kez aynı figür', {
  cards: [
    card(
      'Bir ölçü, bir akor',
      'Bach’ın Do Majör Prelüdü’nde (BWV 846) her ölçü aynı figürdür: sol elde bas ve onun üstünde tutulan bir iç ses, sağ elde üç notalık bir dalga; hepsi iki kez. Kalıbı bir kez tanıyınca her ölçüde yalnızca beş notayı okursun.',
      score(BACH, [3, 4], { labels: { 3: 'C', 4: 'Am/C' } }),
    ),
    card(
      'Yarım ölçü yeter',
      'Ölçünün ilk yarısını oku: bas, iç ses ve dalganın üç notası. İkinci yarı onun tekrarıdır. Bas çevrimi söyler: yedinci ölçüde bas Si, akor Sol Majör: G/B.',
      score(BACH, [6, 6], { mark: { bar: 6, from: 0, to: 2 } }),
    ),
    card(
      'Bizim prelüdlerimiz',
      'Bu figürle her akor dizisi yazılabilir. Şimdi her tonda kuralla yazılmış küçük prelüdler okuyacaksın: renkli ölçünün akorunu bul.',
      figureArt('G', ['I', 'IV', 'V', 'I'], 'bach'),
    ),
  ],
  steps: [
    excerpt({ piece: BACH, bars: [0, 1], bar: 1, chord: 'Dm7/C', ask: 'pattern', pattern: 'bach' }),
    excerpt({ piece: BACH, bars: [12, 12], bar: 12, chord: 'Dm/F', ask: 'symbol' }),
    excerpt({ piece: BACH, bars: [14, 14], bar: 14, chord: 'C/E', ask: 'inversion' }),
    excerpt({ piece: BACH, bars: [24, 24], bar: 24, chord: 'C/G', ask: 'name' }),
    figure({ ask: ['name'], patterns: ['bach'], keys: ['C', 'G', 'F', 'D', 'Am', 'Em', 'Dm'], count: 4 }),
    figure({ ask: ['pattern'], patterns: ['bach', 'broken', 'alberti'], keys: ['C', 'G', 'F'], count: 1 }),
  ],
})

const L5_6 = readingLesson('read-5-6', 'Org Noktası', 'Bas yerinde durur: Bach’ın Do Minör Prelüdü', {
  cards: [
    card(
      'Org noktası',
      'Bas aynı notada kalır, üstündeki akorlar değişir: buna org noktası (pedal noktası) denir. Adı, orgcunun bir pedalı ayağıyla uzun süre basılı tutmasından gelir. Önce bası bul, sonra onu bırakıp üstteki notaları topla.',
      figureArt('C', ['I', 'IV', 'V', 'I'], 'pedal', {}, { labels: { 0: 'C', 1: 'F/C', 2: 'G/C', 3: 'C' } }),
    ),
    card(
      'Bach: Do Minör Küçük Prelüd',
      'Bach’ın Do Minör Küçük Prelüdü’nde (BWV 999) bas altı ölçü boyunca Do’da kalır. Üstünde önce Do Minör, sonra Fa Minör ve gergin bir yedili akor gelir; sonunda yine Do Minör. Bach bu prelüdü lavta için yazdı; burada gitar dizgisinden piyanoya uyarlandı.',
      score(LUTE, [1, 2], { labels: { 1: 'Cm', 2: 'Fm/C' } }),
    ),
    card(
      'Gerilim ve çözülme',
      'Bas kıpırdamazken üstteki akor değişince gerilim doğar; akor yeniden basla uyuşunca rahatlarız. Org noktası çoğu zaman tonun 1. ya da 5. notasındadır. Bach’ın Do Majör Prelüdü de son ölçülerinde önce Sol’ün, sonra Do’nun üstünde durur.',
    ),
  ],
  steps: [
    figure({ ask: ['pedal'], patterns: ['pedal'], keys: ['C', 'G', 'F', 'D', 'Am', 'Dm', 'Em'], count: 2 }),
    figure({ ask: ['name'], patterns: ['pedal'], keys: ['C', 'G', 'F', 'Am', 'Em', 'Dm'], count: 3 }),
    excerpt({ piece: LUTE, bars: [1, 4], bar: 1, chord: 'Cm', ask: 'pedal' }),
    excerpt({ piece: LUTE, bars: [2, 2], bar: 2, chord: 'Fm', above: true, ask: 'name' }),
    excerpt({ piece: LUTE, bars: [1, 2], bar: 2, chord: 'Fm/C', ask: 'pattern', pattern: 'pedal' }),
    excerpt({ piece: LUTE, bars: [6, 6], bar: 6, chord: 'Cm', ask: 'name' }),
  ],
})

const L5_7 = readingLesson('read-5-7', 'Seviye 5 Sınavı', 'Kalıbı tanı, içindeki akoru oku', {
  cards: [
    card(
      'Sınav',
      'On iki soru: önce kalıbı tanı, sonra içindeki akoru oku. Ezgili örneklerde ezgiyi bırak, eşliğe bak.',
    ),
  ],
  shuffle: true,
  steps: [
    figure({ ask: ['pattern'], patterns: ALL_PATTERNS, keys: KEYS, count: 4 }),
    figure({
      ask: ['name'],
      patterns: ['umpa', 'waltz', 'alberti', 'broken', 'open'],
      keys: KEYS,
      melody: true,
      count: 3,
    }),
    figure({ ask: ['name'], patterns: ['block', 'bach', 'pedal'], keys: KEYS, count: 2 }),
    excerpt({
      piece: PRELUDE_4,
      bars: [1, 1],
      bar: 1,
      beats: [0, 1],
      chord: 'Em/G',
      ask: 'pattern',
      pattern: 'repeated',
    }),
    excerpt({
      piece: JOPLIN,
      bars: [6, 6],
      bar: 6,
      staves: [1],
      beats: [0, 1],
      chord: 'C/G',
      ask: 'pattern',
      pattern: 'ragtime',
    }),
    excerpt({ piece: SATIE, bars: [2, 3], bar: 2, chord: 'Gmaj7', ask: 'pattern', pattern: 'waltz' }),
  ],
})

// ---- Level 6: Yedili akorlar ---------------------------------------------------------------

const L6_1 = readingLesson('read-6-1', 'Dört Katlı Kardan Adam', 'Sol7, Do Majör 7, Re Minör 7', {
  cards: [
    card(
      'Yedili akor',
      'Kardan adama bir kat daha ekle: kökten yukarı yedinci nota. Dört nota, yine birer nota atlayarak üst üste: hepsi çizgide ya da hepsi aralıkta. Buna yedili akor denir; adını en üstteki notadan, kökün yedilisinden alır.',
      art(
        'treble',
        ['G4 B4 D5 F5', { marks: ['snowman'], caption: 'hepsi çizgide' }],
        ['F4 A4 C5 E5', { marks: ['snowman'], caption: 'hepsi aralıkta' }],
      ),
    ),
    card(
      'Üç renk',
      'Rengi iki şey verir: alttaki üç sesli akor ve en üstteki yedili. Sol-Si-Re-Fa: majör akor, üstünde küçük yedili: Sol7 (G7). Do-Mi-Sol-Si: majör akor, üstünde büyük yedili: Do Majör 7 (Cmaj7). Re-Fa-La-Do: minör akor, üstünde küçük yedili: Re Minör 7 (Dm7).',
      art(
        'treble',
        ['G4 B4 D5 F5', { label: 'G7' }],
        ['C4 E4 G4 B4', { label: 'Cmaj7' }],
        ['D4 F4 A4 C5', { label: 'Dm7' }],
      ),
    ),
    card(
      'Küçük yedili, büyük yedili',
      'Kökün bir oktav üstüne bak. Yedili ondan bir tam ses aşağıdaysa küçük yedilidir: Sol7’de Fa, Sol’ün bir tam ses altı. Yarım ses aşağıdaysa büyük yedilidir: Do Majör 7’de Si, Do’nun yarım ses altı. Sembolde büyük yedili “maj7” (majör 7) diye yazılır.',
    ),
    card(
      'Dominant 7',
      'En sık göreceğin yedili Sol7 gibi olanıdır: majör akor ve küçük yedili. Tonun 5. derecesinde kurulur; 5. dereceye dominant dendiği için adı dominant 7’dir. Do Majörde Sol7, Sol Majörde Re7.',
    ),
  ],
  steps: [
    step({ ask: ['count'], chords: ['G7', 'C', 'Cmaj7', 'Dm', 'Dm7', 'F', 'Am7'], staff: T, count: 2 }),
    step({
      ask: ['quality'],
      chords: ['G7', 'D7', 'C7', 'Cmaj7', 'Fmaj7', 'Gmaj7', 'Dm7', 'Am7', 'Em7'],
      staff: T,
      count: 3,
    }),
    step({ ask: ['name'], chords: ['G7', 'Cmaj7', 'Dm7', 'Am7', 'Fmaj7', 'D7', 'Em7'], staff: TB, count: 3 }),
    step({ ask: ['parts'], chords: ['G7', 'Cmaj7', 'Dm7', 'A7'], staff: T, count: 1 }),
    excerpt({ piece: SATIE, bars: [0, 1], bar: 0, chord: 'Gmaj7', ask: 'name' }),
  ],
})

const L6_2 = readingLesson('read-6-2', 'Yedili Çevrimleri', '“Yan yana iki nota” kuralı, beşlisiz yedili', {
  cards: [
    card(
      'Yan yana iki nota',
      'Yedili akor çevrilince iki notası yan yana gelir: biri çizgide, öteki hemen bitişiğindeki aralıkta. Bu ikilinin üstteki notası köktür. Sol7’nin 1. çevrimi Si-Re-Fa-Sol: Fa ile Sol yan yana, kök Sol.',
      art('treble', ['B4 D5 F5 G5', { marks: ['second', 'root'], label: 'G7/B' }]),
    ),
    card(
      'Dört nota, dört durum',
      'Dört notanın her biri basa gelebilir: kök durum, 1. çevrim (basta üçlü), 2. çevrim (basta beşli), 3. çevrim (basta yedili). Sembolde bas eğik çizgiden sonra yazılır: G7/B, G7/D, G7/F.',
      art(
        'treble',
        ['G4 B4 D5 F5', { label: 'G7' }],
        ['B4 D5 F5 G5', { label: 'G7/B', marks: ['bass'] }],
        ['D4 F4 G4 B4', { label: 'G7/D', marks: ['bass'] }],
        ['F4 G4 B4 D5', { label: 'G7/F', marks: ['bass'] }],
      ),
    ),
    card(
      'Bach’ta çevrilmiş yedililer',
      'Bach’ın Do Majör Prelüdü’nün ikinci ölçüsü Re Minör 7’nin 3. çevrimidir: basta Do, akorun yedilisi (Dm7/C). Üçüncü ölçü Sol7’nin 1. çevrimi: basta Si (G7/B).',
      score(BACH, [1, 2], { labels: { 1: 'Dm7/C', 2: 'G7/B' } }),
    ),
    card(
      'Beşlisi atlanmış yedili',
      'Gerçek müzikte yedili akorun beşlisi çoğu zaman yazılmaz: Sol-Si-Fa yeter, çünkü rengi üçlü ile yedili verir. Joplin’in sol elinde önce Sol, sonra Fa-Sol-Si: Re yok, yine de Sol7. Üç nota görünce hemen üç sesli bir akor arama: aralarında yedili var mı, bak.',
      score(JOPLIN, [6, 6], { staves: [1], mark: { bar: 6, from: 1, to: 2 } }),
    ),
  ],
  steps: [
    step({
      ask: ['inversion'],
      chords: ['G7', 'C7', 'D7', 'Dm7', 'Am7', 'Cmaj7'],
      inversions: [0, 1, 2, 3],
      staff: T,
      count: 3,
    }),
    step({
      ask: ['root'],
      chords: ['G7', 'D7', 'A7', 'Dm7', 'Em7', 'Fmaj7'],
      inversions: [1, 2, 3],
      staff: TB,
      count: 2,
    }),
    step({ ask: ['symbol'], chords: ['G7', 'C7', 'Dm7', 'Am7'], inversions: [1, 3], staff: T, count: 1 }),
    step({ ask: ['name'], chords: ['G7', 'D7', 'A7', 'E7', 'C7'], staff: TB, noFifth: true, count: 2 }),
    excerpt({ piece: BACH, bars: [7, 7], bar: 7, chord: 'Cmaj7/B', ask: 'inversion' }),
    excerpt({ piece: PATHETIQUE, bars: [0, 0], bar: 0, beats: [1, 2], chord: 'Eb7/Db', ask: 'inversion' }),
    excerpt({ piece: JOPLIN, bars: [6, 6], bar: 6, beats: [1, 2], staves: [1], chord: 'G7', ask: 'name' }),
  ],
})

const L6_3 = readingLesson('read-6-3', 'Eksik ve Yarım Eksik Yedili', 'Bach’ın sevdiği gergin renkler', {
  cards: [
    card(
      'Eksik yedili',
      'Eksik akorun (Si-Re-Fa) üstüne bir küçük üçlü daha: Si-Re-Fa-La♭. Dört notanın arası eşit, üçer yarım ses: buna eksik yedili denir (B°7). Çok gergin bir akordur, hemen bir akora çözülmek ister.',
      art('treble', ['B4 D5 F5 Ab5', { label: 'B°7' }]),
    ),
    card(
      'Yarım eksik yedili',
      'Eksik akorun üstüne bu kez büyük üçlü: Si-Re-Fa-La. Buna yarım eksik yedili denir (Bø7). Majör tonun 7. derecesinde kendiliğinden oluşur; minör tonda 2. derecede.',
      art('treble', ['B4 D5 F5 A5', { label: 'Bø7' }], ['B4 D5 F5 Ab5', { label: 'B°7' }]),
    ),
    card(
      'Bach’ta',
      'Bach’ın Do Majör Prelüdü’nün on ikinci ölçüsü Do♯ eksik 7’dir, basta Sol (C♯°7/G): gerilim artar ve bir sonraki ölçüde Re Minöre çözülür. Do Minör Küçük Prelüd’de de (BWV 999) Si eksik 7, bastaki Do’nun üstünde çalınır.',
      score(BACH, [11, 12], { labels: { 11: 'C♯°7/G', 12: 'Dm/F' } }),
    ),
    card(
      'Beş renk',
      'Yedililerin beş rengi: majör akor ve küçük yedili, dominant 7 (G7); majör akor ve büyük yedili, majör 7 (Cmaj7); minör akor ve küçük yedili, minör 7 (Dm7); eksik akor ve küçük yedili, yarım eksik 7 (Bø7); eksik akor ve eksik yedili, eksik 7 (B°7).',
    ),
  ],
  steps: [
    step({
      ask: ['quality'],
      chords: ['B°7', 'C#°7', 'F#°7', 'G#°7', 'Bø7', 'F#ø7', 'Eø7', 'Dm7', 'G7'],
      staff: T,
      withDim: true,
      count: 4,
    }),
    step({ ask: ['name'], chords: ['B°7', 'C#°7', 'F#°7', 'G#°7', 'Bø7', 'F#ø7', 'Eø7', 'Aø7'], staff: TB, count: 3 }),
    excerpt({ piece: BACH, bars: [11, 11], bar: 11, chord: 'C#°7/G', ask: 'name' }),
    excerpt({ piece: BACH, bars: [13, 13], bar: 13, chord: 'B°7/F', ask: 'name' }),
    excerpt({ piece: LUTE, bars: [4, 4], bar: 4, chord: 'B°7/F', above: true, ask: 'name' }),
    excerpt({ piece: PRELUDE_4, bars: [3, 3], bar: 3, beats: [2, 3], chord: 'Bø7/F', ask: 'name' }),
  ],
})

const L6_4 = readingLesson('read-6-4', 'Bach’ın Akor Haritası', 'Do Majör Prelüd: ilk on bir ölçü', {
  cards: [
    card(
      'Akor haritası',
      'Bir parçanın her ölçüsünün akorunu sırayla yazınca akor haritası çıkar. Bach’ın prelüdünün ilk on bir ölçüsünü birlikte haritalayacağız: her soruda bir ölçü, bir öncekinin akoru üstünde yazılı.',
      score(BACH, [0, 2], { labels: { 0: 'C', 1: 'Dm7/C', 2: 'G7/B' } }),
    ),
    card(
      'Yolculuk',
      'Harita Do Majörde başlar ve dört ölçüde eve döner. Sonra yola çıkar: La Minör, Re7, Sol Majör. Re7, Sol Majörün dominantıdır: parça bir süreliğine Sol Majöre gider.',
    ),
  ],
  steps: [
    excerpt({ piece: BACH, bars: [0, 0], bar: 0, chord: 'C', ask: 'name' }),
    excerpt({ piece: BACH, bars: [0, 1], bar: 1, chord: 'Dm7/C', ask: 'symbol', labels: { 0: 'C' } }),
    excerpt({ piece: BACH, bars: [1, 2], bar: 2, chord: 'G7/B', ask: 'symbol', labels: { 1: 'Dm7/C' } }),
    excerpt({ piece: BACH, bars: [2, 3], bar: 3, chord: 'C', ask: 'name', labels: { 2: 'G7/B' } }),
    excerpt({ piece: BACH, bars: [3, 4], bar: 4, chord: 'Am/C', ask: 'symbol', labels: { 3: 'C' } }),
    excerpt({ piece: BACH, bars: [4, 5], bar: 5, chord: 'D7/C', ask: 'symbol', labels: { 4: 'Am/C' } }),
    excerpt({ piece: BACH, bars: [5, 6], bar: 6, chord: 'G/B', ask: 'symbol', labels: { 5: 'D7/C' } }),
    excerpt({ piece: BACH, bars: [6, 7], bar: 7, chord: 'Cmaj7/B', ask: 'symbol', labels: { 6: 'G/B' } }),
    excerpt({ piece: BACH, bars: [7, 8], bar: 8, chord: 'Am7', ask: 'name', labels: { 7: 'Cmaj7/B' } }),
    excerpt({ piece: BACH, bars: [8, 9], bar: 9, chord: 'D7', ask: 'name', labels: { 8: 'Am7' } }),
    excerpt({ piece: BACH, bars: [9, 10], bar: 10, chord: 'G', ask: 'name', labels: { 9: 'D7' } }),
    excerpt({ piece: BACH, bars: [8, 10], bar: 9, chord: 'D7', ask: 'find' }),
  ],
})

const L6_5 = readingLesson('read-6-5', 'Seviye 6 Sınavı', 'Yedililerin rengi, çevrimi, adı', {
  cards: [
    card(
      'Sınav',
      'On iki soru: yedili akorlar. Farklı notaları say; dört nota varsa yediliyi bul. Çevrimde yan yana iki notaya bak, en alttaki notayla çevrimi söyle.',
    ),
  ],
  shuffle: true,
  steps: [
    step({ ask: ['name'], chords: SEVENTHS, inversions: [0, 1, 2, 3], staff: TB, count: 4 }),
    step({ ask: ['quality'], chords: SEVENTHS, staff: T, withDim: true, count: 2 }),
    step({ ask: ['inversion'], chords: ['G7', 'D7', 'Dm7', 'Cmaj7'], inversions: [0, 1, 2, 3], staff: T, count: 2 }),
    step({ ask: ['symbol'], chords: ['G7', 'D7', 'Am7'], inversions: [1, 2, 3], staff: T, count: 1 }),
    step({ ask: ['name'], chords: ['G7', 'D7', 'A7'], staff: B, noFifth: true, count: 1 }),
    excerpt({ piece: BACH, bars: [15, 15], bar: 15, chord: 'Fmaj7/E', ask: 'symbol' }),
    excerpt({ piece: PATHETIQUE, bars: [1, 1], bar: 1, beats: [1, 2], chord: 'Eb7/G', ask: 'symbol' }),
  ],
})

// ---- Level 7: Tonlar, dereceler, kadanslar ----------------------------------------------------

const L7_1 = readingLesson('read-7-1', 'Donanımdan Tona', 'Majör tonlar ve dereceler: I, IV, V', {
  cards: [
    card(
      'Donanım tonu söyler',
      'Anahtarın yanındaki diyez ve bemoller (donanım) parçanın tonunu söyler. Diyezlerde son diyezin yarım ses üstü tondur: tek diyez Fa♯ ise Sol Majör. Bemollerde sondan bir önceki bemol tondur: Si♭ ile Mi♭ varsa Si♭ Majör; tek bemol varsa Fa Majör. Hiçbiri yoksa Do Majör. Aynı donanımı bir minör ton da kullanır (sonraki ders): son akor tonu doğrular.',
      figureArt('D', ['I'], 'block', {}, { labels: { 0: 'Re Majör' } }),
    ),
    card(
      'Dereceler',
      'Tonun notaları sırayla numaralanır: tonun kendi notası 1, sonraki 2… Her notanın üstüne kurulan akor o derecenin akorudur ve Romen rakamıyla yazılır: büyük rakam majör (I, IV, V), küçük rakam minör (ii, iii, vi), ° eksik (vii°).',
      art(
        'treble',
        ['C4 E4 G4', { label: 'I' }],
        ['F4 A4 C5', { label: 'IV' }],
        ['G4 B4 D5', { label: 'V' }],
        ['A4 C5 E5', { label: 'vi' }],
      ),
    ),
    card(
      'Ev, yol, dönüş',
      'En önemli üç derece: I tonik (ev), IV alt dominant, V dominant (eve çağıran). Halk şarkılarının çoğu yalnızca bu üç akorla eşlenir. V’in üstüne yedili eklenince V7 olur: Do Majörde Sol7, Sol Majörde Re7.',
    ),
  ],
  steps: [
    figure({ ask: ['key'], patterns: ['block'], keys: MAJORS, count: 3 }),
    figure({ ask: ['degree'], patterns: ['block'], keys: ['C', 'G', 'D', 'F', 'Bb'], count: 4 }),
    excerpt({ piece: MORNING, bars: [2, 2], bar: 2, beats: [0, 1], chord: 'D', ask: 'degree', key: 'G' }),
    excerpt({ piece: MORNING, bars: [1, 1], bar: 1, beats: [0, 1], chord: 'C/E', ask: 'degree', key: 'G' }),
    excerpt({ piece: PATHETIQUE, bars: [0, 0], bar: 0, beats: [0, 1], chord: 'Ab', ask: 'degree', key: 'Ab' }),
  ],
})

const L7_2 = readingLesson('read-7-2', 'Minör Tonlar', 'Neden La Minörde Mi Majör var?', {
  cards: [
    card(
      'Paralel ton',
      'Her majör tonun aynı donanımı paylaşan bir minör eşi vardır: paralel minörü. Majör tonun 6. notası onun tonudur. Do Majör ile La Minörde diyez de bemol de yoktur; Sol Majör ile Mi Minörün ikisinde de Fa♯ vardır. Hangisi olduğunu son akor söyler.',
    ),
    card(
      'Yükselen 7. basamak',
      'La Minörde Sol, ton notasına (La) daha güçlü çekilsin diye yarım ses yükseltilir: Sol♯. Bu diyez donanımda değil, notanın önünde yazılır. Böylece 5. derecedeki akor Mi-Sol♯-Si olur: Mi Majör. Für Elise’in La Minör ile Mi Majör arasında gidip gelmesi bundandır.',
      score(ELISE, [2, 3], { labels: { 2: 'i', 3: 'V' } }),
    ),
    card(
      'Minörde dereceler',
      'Minör tonda i ve iv minör; V majör (yükselen 7. basamakla); III ve VI majör; ii° ve vii° eksiktir. La Minörde La Minör (i), Re Minör (iv), Mi Majör (V), Fa Majör (VI).',
      art(
        'treble',
        ['A4 C5 E5', { label: 'i' }],
        ['D4 F4 A4', { label: 'iv' }],
        ['E4 G#4 B4', { label: 'V' }],
        ['F4 A4 C5', { label: 'VI' }],
      ),
    ),
  ],
  steps: [
    figure({
      ask: ['key'],
      patterns: ['block', 'umpa'],
      keys: ['Am', 'Em', 'Dm', 'Bm', 'Gm', 'C', 'G', 'F'],
      count: 4,
    }),
    figure({ ask: ['degree'], patterns: ['block'], keys: ['Am', 'Em', 'Dm', 'Gm', 'Cm'], count: 3 }),
    excerpt({ piece: ELISE, bars: [10, 11], bar: 11, chord: 'E', ask: 'degree', key: 'Am', labels: { 10: 'i' } }),
    excerpt({ piece: PLAINTE, bars: [2, 2], bar: 2, staves: [1], chord: 'Cm', ask: 'degree', key: 'Gm' }),
    excerpt({ piece: PRELUDE_20, bars: [1, 1], bar: 1, beats: [0, 1], chord: 'Ab', ask: 'degree', key: 'Cm' }),
  ],
})

const L7_3 = readingLesson('read-7-3', 'Kadanslar', 'Tam, yarım, plagal, aldatıcı: cümle nasıl biter', {
  cards: [
    card(
      'Kadans',
      'Müzik cümleleri de konuşma gibi biter: kimi noktayla, kimi virgülle, kimi bir sürprizle. Cümlenin son iki akoruna kadans denir. Dört türü çok sık görülür.',
    ),
    card(
      'Tam kadans: V → I',
      'Dominantten toniğe: müzik nokta koyar, “bitti” der. Parçaların çoğu böyle biter.',
      figureArt('C', ['I', 'IV', 'V', 'I'], 'block', {}, { labels: numeralsAbove(['I', 'IV', 'V', 'I']) }),
    ),
    card(
      'Yarım kadans: … → V',
      'Cümle dominantte durur: soru sorar gibi, virgül gibi; devamı beklenir.',
      figureArt('C', ['I', 'vi', 'ii', 'V'], 'block', {}, { labels: numeralsAbove(['I', 'vi', 'ii', 'V']) }),
    ),
    card(
      'Plagal kadans: IV → I',
      'Alt dominantten toniğe: ilahilerin sonundaki yumuşak “amin”. Bu yüzden “amin kadansı” da denir.',
      figureArt('C', ['I', 'V', 'IV', 'I'], 'block', {}, { labels: numeralsAbove(['I', 'V', 'IV', 'I']) }),
    ),
    card(
      'Aldatıcı kadans: V → vi',
      'Dominant eve dönecekken 6. dereceye kayar: kulak şaşırır, cümle bir tur daha döner.',
      figureArt('C', ['I', 'IV', 'V', 'vi'], 'block', {}, { labels: numeralsAbove(['I', 'IV', 'V', 'vi']) }),
    ),
  ],
  steps: [
    figure({ ask: ['cadence'], patterns: ['block'], keys: ['C', 'G', 'F', 'D'], count: 4 }),
    figure({
      ask: ['cadence'],
      patterns: ['umpa', 'waltz', 'alberti'],
      keys: ['C', 'G', 'F', 'Am', 'Em', 'Dm'],
      count: 4,
    }),
  ],
})

const L7_4 = readingLesson('read-7-4', 'Eserden: Cümle Sonları', 'Sabah Duası, Für Elise, Chopin', {
  cards: [
    card(
      'Sabah Duası',
      'Çaykovski’nin Çocuk Albümü’nden “Sabah Duası” Sol Majördedir (donanımda tek diyez: Fa♯). Her vuruş bir akor, tıpkı bir koral gibi. Akorları tondaki dereceleriyle okuyalım.',
      score(MORNING, [0, 1]),
    ),
    card(
      'İki cümle, iki kadans',
      'Sekizinci ölçüde cümle Re Majör akoruyla durur: Sol Majörde V, yani yarım kadans, virgül. On altıncı ölçüde Re7’den Sol Majöre gelir (V7 → I): tam kadans, nokta.',
      score(MORNING, [14, 15], { labels: { 14: 'ii7 · V7', 15: 'I' } }),
    ),
    card(
      'Für Elise’in cümlesi',
      'Für Elise’in ilk cümlesi La Minör ile Mi Majör arasında gidip gelir ve Mi Majörden La’ya iner: V → i, tam kadans.',
      score(ELISE, [7, 8], { labels: { 7: 'V', 8: 'i' } }),
    ),
    card(
      'Chopin’in virgülü',
      'Chopin’in Do Minör Prelüdü’nün ilk ölçüsü kendi başına bir cümledir: i – iv – V7 – i. Dördüncü ölçü ise Sol Majörde durur: Do Minörde V, yarım kadans.',
      score(PRELUDE_20, [3, 3], { mark: { bar: 3, from: 3, to: 4 } }),
    ),
  ],
  steps: [
    excerpt({ piece: MORNING, bars: [0, 0], bar: 0, beats: [0, 1], chord: 'G', ask: 'degree', key: 'G' }),
    excerpt({ piece: MORNING, bars: [2, 2], bar: 2, beats: [1, 2], chord: 'Em', ask: 'degree', key: 'G' }),
    excerpt({ piece: MORNING, bars: [2, 2], bar: 2, beats: [2, 3], chord: 'Am/C', ask: 'degree', key: 'G' }),
    excerpt({ piece: MORNING, bars: [5, 5], bar: 5, beats: [0, 1], chord: 'D7/F#', ask: 'degree', key: 'G' }),
    excerpt({
      piece: MORNING,
      bars: [6, 7],
      bar: 7,
      beats: [2, 3],
      chord: 'D',
      ask: 'degree',
      key: 'G',
      hint: 'Cümlenin son akoru: V’de durunca yarım kadans.',
    }),
    excerpt({ piece: MORNING, bars: [14, 15], bar: 14, beats: [2, 3], chord: 'D7', ask: 'degree', key: 'G' }),
    excerpt({ piece: ELISE, bars: [2, 3], bar: 2, chord: 'Am', ask: 'degree', key: 'Am' }),
    excerpt({ piece: PRELUDE_20, bars: [2, 2], bar: 2, beats: [0, 1], chord: 'G7', ask: 'degree', key: 'Cm' }),
    figure({ ask: ['cadence'], patterns: ['block', 'umpa'], keys: ['G', 'C', 'Am'], count: 2 }),
  ],
})

const L7_5 = readingLesson('read-7-5', 'Seviye 7 Sınavı', 'Ton, derece, kadans', {
  cards: [
    card('Sınav', 'On iki soru: donanımdan tonu bul, akorların derecesini söyle, cümlenin nasıl bittiğini tanı.'),
  ],
  shuffle: true,
  steps: [
    figure({ ask: ['key'], patterns: ['block', 'umpa', 'waltz'], keys: [...MAJORS, ...MINORS], count: 3 }),
    figure({ ask: ['degree'], patterns: ['block'], keys: ['C', 'G', 'D', 'F', 'Bb', 'Am', 'Em', 'Dm'], count: 3 }),
    figure({ ask: ['degree'], patterns: ['block'], keys: ['C', 'G', 'F'], sevenths: true, count: 1 }),
    figure({
      ask: ['cadence'],
      patterns: ['block', 'alberti', 'umpa'],
      keys: ['C', 'G', 'D', 'F', 'Am', 'Em'],
      count: 3,
    }),
    excerpt({ piece: PATHETIQUE, bars: [0, 0], bar: 0, beats: [1, 2], chord: 'Eb7/Db', ask: 'degree', key: 'Ab' }),
    excerpt({ piece: PRELUDE_7, bars: [1, 2], bar: 2, beats: [0, 1.5], chord: 'E7', ask: 'degree', key: 'A' }),
  ],
})

// ---- Level 8: Akor ilerlemeleri --------------------------------------------------------------

const L8_1 = readingLesson('read-8-1', 'Halk Şarkıları ve Blues', 'I–IV–V–I ve on iki ölçülük blues', {
  cards: [
    card(
      'Akor ilerlemesi',
      'Akorların sırasına akor ilerlemesi denir. Bazı ilerlemeler o kadar sık kullanılır ki adları vardır: birini tanıyınca yüzlerce şarkıyı tanırsın. Romen rakamıyla yazılınca her tonda aynıdır.',
    ),
    card(
      'I–IV–V–I',
      'En temel ilerleme: evden çık (I), uzaklaş (IV), eve çağrıl (V), dön (I). Halk ve çocuk şarkılarının çoğu bu üç akorla eşlenir.',
      figureArt('G', ['I', 'IV', 'V', 'I'], 'umpa', {}, { labels: numeralsAbove(['I', 'IV', 'V', 'I']) }),
    ),
    card(
      'On iki ölçülük blues',
      'Blues’un iskeleti on iki ölçüdür: dört ölçü I, iki ölçü IV, iki ölçü I, sonra V, IV, I ve dönüşte yine V. Akorlar çoğu zaman yedili çalınır: I7, IV7, V7. Aşağıda son dört ölçü.',
      figureArt('C', ['V7', 'IV7', 'I7', 'V7'], 'umpa', {}, { labels: numeralsAbove(['V7', 'IV7', 'I7', 'V7']) }),
    ),
  ],
  steps: [
    figure({
      ask: ['missing'],
      patterns: ['block', 'umpa'],
      keys: ['C', 'G', 'F', 'D'],
      progressions: ['basic'],
      count: 3,
    }),
    figure({
      ask: ['find'],
      patterns: ['block', 'umpa', 'waltz'],
      keys: ['C', 'G', 'F', 'D', 'A'],
      progressions: ['basic'],
      count: 2,
    }),
    figure({
      ask: ['missing'],
      patterns: ['umpa', 'ragtime'],
      keys: ['C', 'G', 'F'],
      progressions: ['blues'],
      count: 2,
    }),
    figure({ ask: ['degree'], patterns: ['umpa'], keys: ['C', 'G', 'F', 'D'], count: 1 }),
  ],
})

const L8_2 = readingLesson('read-8-2', 'Pop’un Dört Akoru', 'I–V–vi–IV ve 50’lerin ilerlemesi', {
  cards: [
    card(
      'Pop’un dört akoru',
      'I–V–vi–IV: Do Majörde Do, Sol, La Minör, Fa. Son elli yılın sayısız pop şarkısı bu dört akorla döner. Sıra kayınca da (vi–IV–I–V) aynı dört akor, aynı renk.',
      figureArt('C', ['I', 'V', 'vi', 'IV'], 'block', {}, { labels: numeralsAbove(['I', 'V', 'vi', 'IV']) }),
    ),
    card(
      '50’lerin ilerlemesi',
      'I–vi–IV–V: aynı dört akor, başka bir sırayla. 1950’lerin şarkılarında o kadar çok kullanıldı ki adını oradan aldı; sonra sayısız baladda.',
      figureArt('G', ['I', 'vi', 'IV', 'V'], 'waltz', {}, { labels: numeralsAbove(['I', 'vi', 'IV', 'V']) }),
    ),
    card(
      'Nasıl ayırırım?',
      'İkinci akora bak: V ise pop’un dört akoru, vi ise 50’lerin ilerlemesi. Önce donanımdan tonu bul, sonra her ölçünün akorunu derece olarak oku.',
    ),
  ],
  steps: [
    figure({
      ask: ['progression'],
      patterns: ['block', 'umpa', 'broken'],
      keys: ['C', 'G', 'D', 'F'],
      progressions: ['pop', 'fifties', 'basic'],
      count: 3,
    }),
    figure({
      ask: ['missing'],
      patterns: ['block', 'umpa', 'alberti'],
      keys: ['C', 'G', 'D', 'F', 'Bb'],
      progressions: ['pop', 'fifties'],
      count: 3,
    }),
    figure({
      ask: ['find'],
      patterns: ['block', 'waltz'],
      keys: ['C', 'G', 'F'],
      progressions: ['pop', 'fifties'],
      count: 2,
    }),
  ],
})

const L8_3 = readingLesson('read-8-3', 'Caz ve Beşliler Çemberi', 'ii–V–I, vi–ii–V–I ve Pachelbel', {
  cards: [
    card(
      'ii–V–I',
      'Cazın en sık ilerlemesi: ii7 – V7 – Imaj7. Do Majörde Re Minör 7, Sol7, Do Majör 7. Her akorun kökü bir öncekinden beş nota aşağıda: Re, Sol, Do.',
      figureArt(
        'C',
        ['ii7', 'V7', 'Imaj7', 'Imaj7'],
        'block',
        {},
        { labels: numeralsAbove(['ii7', 'V7', 'Imaj7', 'Imaj7']) },
      ),
    ),
    card(
      'Beşliler çemberi',
      'vi–ii–V–I’de kökler hep beş nota aşağı iner: La, Re, Sol, Do. Bach da bunu sever: Do Majör Prelüdü’nün dokuzuncu, onuncu ve on birinci ölçüleri La Minör 7, Re7, Sol Majör: Sol Majörde ii – V – I.',
      score(BACH, [8, 10], { labels: { 8: 'ii7', 9: 'V7', 10: 'I' } }),
    ),
    card(
      'Pachelbel kalıbı',
      'Johann Pachelbel’in Re Majör Kanonu’nun sekiz akoru: I–V–vi–iii–IV–I–IV–V. Bas basamak basamak iner; bugün de birçok şarkı bu iskeleti ödünç alır. Aşağıda ilk dört akor.',
      figureArt('D', ['I', 'V', 'vi', 'iii'], 'block', {}, { labels: numeralsAbove(['I', 'V', 'vi', 'iii']) }),
    ),
  ],
  steps: [
    figure({
      ask: ['progression'],
      patterns: ['block', 'umpa'],
      keys: ['C', 'G', 'F', 'D', 'Bb'],
      progressions: ['two-five-one', 'circle', 'classic'],
      count: 3,
    }),
    figure({
      ask: ['missing'],
      patterns: ['block'],
      keys: ['C', 'G', 'D'],
      progressions: ['pachelbel', 'circle', 'two-five-one'],
      count: 3,
    }),
    excerpt({ piece: BACH, bars: [8, 10], bar: 8, chord: 'Am7', ask: 'degree', key: 'G' }),
    excerpt({ piece: BACH, bars: [8, 10], bar: 9, chord: 'D7', ask: 'degree', key: 'G', labels: { 8: 'ii7' } }),
    figure({ ask: ['degree'], patterns: ['block'], keys: ['C', 'F', 'G', 'D'], sevenths: true, count: 1 }),
  ],
})

const L8_4 = readingLesson('read-8-4', 'Minör Kalıplar', 'Endülüs kadansı ve i–iv–V–i', {
  cards: [
    card(
      'Endülüs kadansı',
      'i–VII–VI–V: La Minörde La Minör, Sol, Fa, Mi. Bas dört basamak iner. İspanya’nın Endülüs bölgesinin flamenko müziğinden gelir; birçok pop ve rock şarkısında da duyulur.',
      figureArt('Am', ['i', 'VII', 'VI', 'V'], 'block', {}, { labels: numeralsAbove(['i', 'VII', 'VI', 'V']) }),
    ),
    card(
      'Minörün ana yolu',
      'i–iv–V–i: La Minör, Re Minör, Mi Majör, La Minör. Minörde de V majördür (yükselen 7. basamak: Sol♯).',
      figureArt('Am', ['i', 'iv', 'V', 'i'], 'umpa', {}, { labels: numeralsAbove(['i', 'iv', 'V', 'i']) }),
    ),
    card(
      'Minörden pop döngüsü',
      'i–VI–III–VII: La Minör, Fa, Do, Sol. Pop’un dört akoru, La Minörden başlayınca: hüzünlü ama akıcı.',
    ),
  ],
  steps: [
    figure({
      ask: ['progression'],
      patterns: ['block', 'umpa', 'waltz'],
      keys: ['Am', 'Em', 'Dm', 'Gm', 'Bm'],
      progressions: ['andalusian', 'minor', 'minor-pop'],
      count: 3,
    }),
    figure({
      ask: ['missing'],
      patterns: ['block', 'umpa'],
      keys: ['Am', 'Em', 'Dm', 'Cm'],
      progressions: ['andalusian', 'minor'],
      count: 2,
    }),
    figure({
      ask: ['find'],
      patterns: ['block', 'broken'],
      keys: ['Am', 'Em', 'Dm'],
      progressions: ['andalusian', 'minor-pop'],
      count: 2,
    }),
    excerpt({ piece: PRELUDE_20, bars: [2, 2], bar: 2, beats: [0, 1], chord: 'G7', ask: 'degree', key: 'Cm' }),
  ],
})

const L8_5 = readingLesson('read-8-5', 'Eserden ve Sınav', 'Gymnopédie, Chopin, Patetik', {
  cards: [
    card(
      'Gymnopédie: sallanan iki akor',
      'Satie’nin Birinci Gymnopédie’si iki majör 7 akoru arasında sallanır: Sol Majör 7 ve Re Majör 7. Re Majörde bunlar IVmaj7 ile Imaj7: ilerleme bir yere gitmez, sallanır; parçanın dinginliği buradan gelir.',
      score(SATIE, [0, 1], { labels: { 0: 'IVmaj7', 1: 'Imaj7' } }),
    ),
    card(
      'Chopin: dört akorluk cümle',
      'Chopin’in Do Minör Prelüdü’nün ilk ölçüsü tek başına bir cümledir: i – iv – V7 – i (Do Minör, Fa Minör, Sol7, Do Minör). İkinci ölçü La♭ Majörle (VI) başlar.',
      score(PRELUDE_20, [0, 0]),
    ),
    card(
      'Patetik: I ile V7',
      'Beethoven’ın Patetik Sonatı’nın ağır bölümü La♭ Majördedir (dört bemol). İlk iki ölçüde I ile V7 gidip gelir: La♭, Mi♭7/Re♭, La♭/Do, Mi♭7/Sol. Sağ el hem ezgiyi hem iç sesleri çalar: akoru iki elden topla.',
      score(PATHETIQUE, [0, 1], { labels: { 0: 'I · V7', 1: 'I · V7' } }),
    ),
    card('Sınav', 'Şimdi karışık on iki soru: eserlerden ve kuralla yazılmış örneklerden.'),
  ],
  shuffle: true,
  steps: [
    excerpt({ piece: SATIE, bars: [0, 1], bar: 0, chord: 'Gmaj7', ask: 'degree', key: 'D' }),
    excerpt({ piece: SATIE, bars: [0, 1], bar: 1, chord: 'Dmaj7', ask: 'degree', key: 'D' }),
    excerpt({ piece: PRELUDE_20, bars: [0, 0], bar: 0, beats: [1, 2], chord: 'Fm7', ask: 'degree', key: 'Cm' }),
    excerpt({ piece: PATHETIQUE, bars: [1, 1], bar: 1, beats: [0, 1], chord: 'Ab/C', ask: 'degree', key: 'Ab' }),
    excerpt({ piece: PATHETIQUE, bars: [1, 1], bar: 1, beats: [1, 2], chord: 'Eb7/G', ask: 'name' }),
    excerpt({ piece: BACH, bars: [0, 3], bar: 0, chord: 'C', ask: 'progression', key: 'C', progression: 'classic' }),
    figure({
      ask: ['progression'],
      patterns: ['block', 'umpa', 'waltz', 'alberti'],
      keys: ['C', 'G', 'D', 'F', 'Am', 'Em', 'Dm'],
      count: 3,
    }),
    figure({ ask: ['missing'], patterns: ['block', 'umpa'], keys: ['C', 'G', 'F', 'Bb', 'Am', 'Dm'], count: 2 }),
    figure({ ask: ['find'], patterns: ['block', 'waltz'], keys: ['C', 'G', 'D', 'Am'], count: 1 }),
  ],
})

export const HARMONY_LEVELS = [
  {
    level: 5,
    title: 'Eşlik Kalıpları',
    text: 'Blok, um-pa-pa, Alberti, arpej, Bach’ın figürü, org noktası',
    lessons: [L5_1, L5_2, L5_3, L5_4, L5_5, L5_6, L5_7],
  },
  {
    level: 6,
    title: 'Yedili Akorlar',
    text: 'Dört katlı kardan adam, çevrimleri, Bach’ın haritası',
    lessons: [L6_1, L6_2, L6_3, L6_4, L6_5],
  },
  {
    level: 7,
    title: 'Tonlar ve Kadanslar',
    text: 'Donanımdan tona, dereceler, cümle nasıl biter',
    lessons: [L7_1, L7_2, L7_3, L7_4, L7_5],
  },
  {
    level: 8,
    title: 'Akor İlerlemeleri',
    text: 'Halk şarkısı, pop, caz, flamenko, blues',
    lessons: [L8_1, L8_2, L8_3, L8_4, L8_5],
  },
]
