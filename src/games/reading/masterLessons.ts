// Level 10 of the Akor Okuma Atölyesi, Usta Eserler: whole pieces read as
// a chord map. Bach's C major prelude from the first bar to the last, his
// little C minor prelude for lute over its pedal points and falling bass,
// Chopin's C minor prelude beat by beat, Satie's sevenths and Für Elise's
// left hand, and the first bars of the Moonlight Sonata in triplets (the
// only score shared under CC BY-SA: its typesetter is named on its cards).
// Every answer key is checked against the score data by the tests. Data
// only, like `lessons.ts`.

import { card, excerpt, readingLesson, score } from './kit'

const BACH = 'bach-bwv846'
const LUTE = 'bach-bwv999'
const PRELUDE_20 = 'chopin-28-20'
const SATIE = 'satie-gymnopedie-1'
const ELISE = 'beethoven-woo59'
const MOON = 'beethoven-27-2'

const L10_1 = readingLesson('read-10-1', 'Bach’ın Prelüdü Baştan Sona', 'BWV 846: 35 ölçünün akor haritası', {
  cards: [
    card(
      'Akor haritası',
      'Bach’ın Do Majör Prelüdü’nde her ölçü tek bir akordur: el aynı figürü iki kez çalar. Bir eseri okumanın en hızlı yolu her ölçünün akorunu bulup üstüne yazmaktır; buna akor haritası denir. Bu derste haritayı baştan sona birlikte çıkaracağız.',
      score(BACH, [0, 3], { labels: { 0: 'C', 1: 'Dm7/C', 2: 'G7/B', 3: 'C' } }),
    ),
    card(
      'Eserin yolu',
      'İlk dört ölçü Do Majörde bir kadanstır. Sonra müzik Sol Majöre gider: 11. ölçüde Re7’den Sol’e varır. 12–19. ölçülerde eksik yedililerle yeniden Do’ya döner. 24. ölçüden 31. ölçüye kadar bas hep Sol’dür (dominantın org noktası), son dört ölçüde bas Do’da kalır.',
    ),
    card(
      'Yarım ölçü yeter',
      'Her ölçünün ikinci yarısı ilkinin aynısıdır: akoru bulmak için ilk sekiz notayı oku. En alttaki nota çevrimi söyler; çoğu ölçüde sol elin ilk notasıdır.',
    ),
  ],
  steps: [
    excerpt({ piece: BACH, bars: [0, 1], bar: 1, chord: 'Dm7/C', ask: 'symbol', labels: { 0: 'C' } }),
    excerpt({ piece: BACH, bars: [4, 5], bar: 5, chord: 'D7/C', ask: 'symbol', labels: { 4: 'Am/C' } }),
    excerpt({ piece: BACH, bars: [6, 7], bar: 7, chord: 'Cmaj7/B', ask: 'symbol', labels: { 6: 'G/B' } }),
    excerpt({
      piece: BACH,
      bars: [8, 10],
      bar: 10,
      chord: 'G',
      ask: 'name',
      labels: { 8: 'Am7', 9: 'D7' },
      hint: 'Re7’nin ardından:',
    }),
    excerpt({ piece: BACH, bars: [11, 11], bar: 11, chord: 'C♯°7/G', ask: 'symbol' }),
    excerpt({ piece: BACH, bars: [12, 13], bar: 13, chord: 'B°7/F', ask: 'symbol', labels: { 12: 'Dm/F' } }),
    excerpt({ piece: BACH, bars: [14, 15], bar: 15, chord: 'Fmaj7/E', ask: 'symbol', labels: { 14: 'C/E' } }),
    excerpt({ piece: BACH, bars: [16, 17], bar: 17, chord: 'G7', ask: 'name', labels: { 16: 'Dm7' } }),
    excerpt({ piece: BACH, bars: [18, 19], bar: 19, chord: 'C7', ask: 'name', labels: { 18: 'C' } }),
    excerpt({ piece: BACH, bars: [20, 21], bar: 21, chord: 'F♯°7', ask: 'name', labels: { 20: 'Fmaj7' } }),
    excerpt({ piece: BACH, bars: [26, 28], bar: 26, chord: 'G7', ask: 'pedal' }),
    excerpt({ piece: BACH, bars: [27, 27], bar: 27, chord: 'F♯°7/E♭', above: true, ask: 'name' }),
    excerpt({ piece: BACH, bars: [31, 32], bar: 32, chord: 'Dm7/C', ask: 'symbol', labels: { 31: 'C7' } }),
  ],
})

const L10_2 = readingLesson('read-10-2', 'Bach’ın Lavta Prelüdü', 'BWV 999: org noktası ve inen bas', {
  cards: [
    card(
      'Lavta için',
      'Bach bu küçük prelüdü lavta için yazdı. Her ölçüde önce bas gelir, üstünde aynı akor kırık kırık çalınır. İlk ölçülerde bas Do’da kalır: org noktası. Akoru basın üstündeki notalardan oku.',
      score(LUTE, [0, 1]),
    ),
    card(
      'İnen bas',
      'Yedinci ölçüden onuncuya bas adım adım iner: Do, Si♭, La♭, Sol. Bas değiştikçe sembol de değişir: Cm, Cm7/B♭, A♭maj7, Cm/G. Bas inerken akorun hangi notasının alta geçtiğine bak.',
      score(LUTE, [6, 9], { labels: { 6: 'Cm', 7: 'Cm7/B♭', 8: 'A♭maj7', 9: 'Cm/G' } }),
    ),
    card(
      'İki uzun org noktası',
      'Ortada bas uzun süre Re’de kalır (19–32. ölçüler), sonra Sol’de (33. ölçüden sona). Üstteki akorlar değişirken bas yerinden kıpırdamaz: akoru üst notalardan oku, bası ayrı say.',
    ),
  ],
  steps: [
    excerpt({ piece: LUTE, bars: [0, 0], bar: 0, chord: 'Cm', ask: 'name' }),
    excerpt({ piece: LUTE, bars: [4, 4], bar: 4, chord: 'B°7/F', above: true, ask: 'symbol' }),
    excerpt({ piece: LUTE, bars: [6, 7], bar: 7, chord: 'Cm7/B♭', ask: 'symbol', labels: { 6: 'Cm' } }),
    excerpt({ piece: LUTE, bars: [7, 8], bar: 8, chord: 'A♭maj7', ask: 'name', labels: { 7: 'Cm7/B♭' } }),
    excerpt({ piece: LUTE, bars: [8, 9], bar: 9, chord: 'Cm/G', ask: 'symbol', labels: { 8: 'A♭maj7' } }),
    excerpt({ piece: LUTE, bars: [10, 10], bar: 10, chord: 'F♯°7', ask: 'name' }),
    excerpt({ piece: LUTE, bars: [13, 14], bar: 14, chord: 'E♭maj7', ask: 'name', labels: { 13: 'Gm' } }),
    excerpt({ piece: LUTE, bars: [15, 15], bar: 15, chord: 'Aø7', ask: 'symbol' }),
    excerpt({ piece: LUTE, bars: [16, 16], bar: 16, chord: 'D7', ask: 'name' }),
    excerpt({ piece: LUTE, bars: [18, 21], bar: 18, chord: 'Gm/D', ask: 'pedal' }),
    excerpt({ piece: LUTE, bars: [24, 24], bar: 24, chord: 'C♯°7', above: true, ask: 'name' }),
    excerpt({ piece: LUTE, bars: [36, 36], bar: 36, chord: 'G', ask: 'name' }),
    excerpt({ piece: LUTE, bars: [38, 38], bar: 38, chord: 'Cm/G', ask: 'symbol' }),
  ],
})

const L10_3 = readingLesson('read-10-3', 'Chopin: Vuruş Vuruş', 'Do Minör Prelüd, Op. 28 No. 20', {
  cards: [
    card(
      'Her vuruşta bir akor',
      'Chopin’in Do Minör Prelüdü’nde her vuruş yeni bir akordur: dört vuruş, dört akor. Ölçü ölçü değil, vuruş vuruş oku. Kalın akorlarda iki elin notalarını birlikte topla ve kardan adama diz.',
      score(PRELUDE_20, [0, 0]),
    ),
    card(
      'İlk ölçü',
      'Eser bir kadansla açılır: Do Minör, Fa Minör 7, Sol7 (ezgide geçen bir Mi♭ ile), yine Do Minör. Ezgideki geçen notalar akorun dışında kalabilir; akoru kalın sesler ve bas söyler.',
    ),
    card(
      'Bası izle',
      'Çevrimleri bas söyler. Beşinci ölçüde bas önce Do’da kalır (Cm, A♭/C), sonra Si♭’ye iner (Gm/B♭); altıncı ölçünün sonunda Fa’ya (G7/F). Bas inerken üstteki akor değişir ama kök hep kardan adamın en altındadır.',
    ),
  ],
  steps: [
    excerpt({ piece: PRELUDE_20, bars: [0, 0], bar: 0, beats: [0, 1], chord: 'Cm', ask: 'name' }),
    excerpt({ piece: PRELUDE_20, bars: [0, 0], bar: 0, beats: [1, 2], chord: 'Fm7', ask: 'name' }),
    excerpt({ piece: PRELUDE_20, bars: [1, 1], bar: 1, beats: [0, 1], chord: 'A♭', ask: 'name' }),
    excerpt({ piece: PRELUDE_20, bars: [1, 1], bar: 1, beats: [1, 2], chord: 'D♭', ask: 'name' }),
    excerpt({ piece: PRELUDE_20, bars: [2, 2], bar: 2, beats: [0, 1], chord: 'G7', ask: 'symbol' }),
    excerpt({ piece: PRELUDE_20, bars: [2, 2], bar: 2, beats: [1, 2], chord: 'C7', ask: 'name' }),
    excerpt({ piece: PRELUDE_20, bars: [3, 3], bar: 3, beats: [0, 1], chord: 'D7', ask: 'name' }),
    excerpt({ piece: PRELUDE_20, bars: [3, 3], bar: 3, beats: [1, 2], chord: 'G', ask: 'name' }),
    excerpt({ piece: PRELUDE_20, bars: [4, 4], bar: 4, beats: [1, 2], chord: 'A♭/C', ask: 'symbol' }),
    excerpt({ piece: PRELUDE_20, bars: [4, 4], bar: 4, beats: [3, 4], chord: 'Gm/B♭', ask: 'symbol' }),
    excerpt({ piece: PRELUDE_20, bars: [5, 5], bar: 5, beats: [3, 4], chord: 'G7/F', ask: 'symbol' }),
    excerpt({ piece: PRELUDE_20, bars: [6, 6], bar: 6, beats: [2, 3], chord: 'G7/B', ask: 'symbol' }),
    excerpt({ piece: PRELUDE_20, bars: [12, 12], bar: 12, chord: 'Cm', ask: 'name' }),
  ],
})

const L10_4 = readingLesson('read-10-4', 'Satie ve Für Elise', 'Yedililerin ezgisi, sol elin güç akoru', {
  cards: [
    card(
      'Satie’nin yedilileri',
      'Birinci Gymnopédie iki yedili akorla açılır ve uzun süre onlarda kalır: Gmaj7 ve Dmaj7. Her ölçünün başında bas gelir, akor ardından; ezgi üstte yavaşça dolaşır. Ezginin notaları da akorun renginin bir parçasıdır.',
      score(SATIE, [0, 1], { labels: { 0: 'Gmaj7', 1: 'Dmaj7' } }),
    ),
    card(
      'Für Elise’de sol el',
      'Für Elise’de sol el La-Mi-La çalar: kök ve beşli, üçlü yok. Tek başına güç akorudur (A5). Üçlüyü (Do) sağ el verir ve akor La Minör olur. Mi’li ölçülerde sağ elin Sol♯’si akoru Mi Majör yapar.',
      score(ELISE, [2, 3], { labels: { 2: 'Am', 3: 'E' } }),
    ),
  ],
  steps: [
    excerpt({ piece: SATIE, bars: [0, 1], bar: 1, chord: 'Dmaj7', ask: 'symbol', labels: { 0: 'Gmaj7' } }),
    excerpt({ piece: SATIE, bars: [16, 17], bar: 16, chord: 'F♯m', ask: 'name' }),
    excerpt({ piece: SATIE, bars: [16, 17], bar: 17, chord: 'Bm', ask: 'name', labels: { 16: 'F♯m' } }),
    excerpt({ piece: SATIE, bars: [18, 19], bar: 19, chord: 'Em7', ask: 'symbol', labels: { 18: 'Em' } }),
    excerpt({ piece: SATIE, bars: [22, 22], bar: 22, chord: 'Em7/D', ask: 'symbol' }),
    excerpt({ piece: SATIE, bars: [25, 25], bar: 25, chord: 'D7', ask: 'name' }),
    excerpt({ piece: SATIE, bars: [37, 38], bar: 38, chord: 'D', ask: 'name', labels: { 37: 'Am7' } }),
    excerpt({ piece: ELISE, bars: [2, 2], bar: 2, from: [1], chord: 'A5', ask: 'symbol' }),
    excerpt({ piece: ELISE, bars: [2, 2], bar: 2, chord: 'Am', ask: 'name' }),
    excerpt({ piece: ELISE, bars: [2, 3], bar: 3, chord: 'E', ask: 'name', labels: { 2: 'Am' } }),
  ],
})

const L10_5 = readingLesson('read-10-5', 'Ay Işığı Sonatı', 'Op. 27 No. 2: üçleme arpejlerinden akor', {
  cards: [
    card(
      'Üçlemeler',
      'Sağ el baştan sona üçleme çalar: her vuruşa üç nota. Bunu ilk üçlemenin üstündeki küçük 3 söyler; sonra artık yazılmaz. Üç nota hep aynı akorun notalarıdır, sol elin oktavı bası verir. Akoru okumak için üçlemenin notalarını topla, bası ekle.',
      score(MOON, [0, 1]),
    ),
    card(
      'Do♯ Minör',
      'Eser Do♯ minördür (dört diyez, Mi Majörle aynı donanım). İlk ölçü Do♯-Mi-Sol♯: Do♯ Minör. İkinci ölçüde bas Si’ye iner, üstteki üçlemeler aynı kalır: Si, akorun yedilisi gibi okunur (C♯m7/B).',
    ),
    card(
      'Napoli akoru',
      'Üçüncü ölçünün ikinci yarısında bas Fa♯, üstte Re-Fa♯-La: Re Majör, birinci çevrimde (D/F♯). Do♯ minörde Re Majör, tonun yarım ses üstündeki akordur; buna Napoli akoru denir.',
    ),
    card(
      'Bekleyen dörtlü yine',
      'Dördüncü ölçüde her vuruş başka bir akor: G♯7, C♯m/G♯, G♯sus4, G♯7. Üçüncü vuruştaki sus4’ü Renkli Akorlar’dan tanıyorsun: Sol♯ basın üstünde Do♯ dörtlüdür, sonra Si♯’ye, üçlüye iner.',
    ),
    card(
      'Nota dizgisi',
      'Bu derste gördüğün notalar Stewart Holmes’un Mutopia Projesi için yaptığı dizgiden aktarıldı ve Creative Commons Attribution-ShareAlike 2.5 lisansıyla paylaşılıyor. Eserin kendisi kamu malıdır.',
    ),
  ],
  steps: [
    excerpt({ piece: MOON, bars: [0, 0], bar: 0, chord: 'C♯m', ask: 'name' }),
    excerpt({ piece: MOON, bars: [0, 1], bar: 1, chord: 'C♯m7/B', ask: 'symbol', labels: { 0: 'C♯m' } }),
    excerpt({ piece: MOON, bars: [2, 2], bar: 2, beats: [0, 2], chord: 'A', ask: 'name' }),
    excerpt({ piece: MOON, bars: [2, 2], bar: 2, beats: [2, 4], chord: 'D/F♯', ask: 'symbol' }),
    excerpt({ piece: MOON, bars: [3, 3], bar: 3, beats: [0, 1], chord: 'G♯7', ask: 'name' }),
    excerpt({ piece: MOON, bars: [3, 3], bar: 3, beats: [1, 2], chord: 'C♯m/G♯', ask: 'symbol' }),
    excerpt({ piece: MOON, bars: [3, 3], bar: 3, beats: [2, 3], chord: 'G♯sus4', ask: 'symbol' }),
    excerpt({ piece: MOON, bars: [4, 4], bar: 4, chord: 'C♯m', ask: 'count' }),
    excerpt({ piece: MOON, bars: [5, 5], bar: 5, chord: 'G♯7/B♯', ask: 'symbol' }),
    excerpt({ piece: MOON, bars: [6, 6], bar: 6, beats: [2, 4], chord: 'F♯m', ask: 'name' }),
    excerpt({ piece: MOON, bars: [7, 7], bar: 7, beats: [2, 4], chord: 'B7', ask: 'name' }),
    excerpt({ piece: MOON, bars: [8, 8], bar: 8, chord: 'E', ask: 'name' }),
    excerpt({ piece: MOON, bars: [9, 9], bar: 9, chord: 'Em', ask: 'name' }),
  ],
})

export const MASTER_LEVEL = {
  level: 10,
  title: 'Usta Eserler',
  text: 'Bach, Chopin, Satie, Beethoven: baştan sona akor haritası',
  lessons: [L10_1, L10_2, L10_3, L10_4, L10_5],
}
