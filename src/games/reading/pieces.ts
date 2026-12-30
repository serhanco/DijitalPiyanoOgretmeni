// The pieces the Akor Okuma Atölyesi reads chords from that are not in the
// Etüt Kitaplığı (imported from the Mutopia Project by
// scripts/etudes/import.mjs, all Public Domain but the Moonlight Sonata's CC
// BY-SA typesetting; of the longer ones only their first bars: Für Elise 23,
// Pathétique's slow movement 7, Chopin's E minor prelude 12, The Entertainer
// 20, Moonlight 22; BWV 999 moved from Mutopia's guitar typesetting back to
// Bach's C minor on two piano staves), and the lookup of any piece by its
// score id.

import { ETUDE_PIECES } from '../etudes/catalog'
import { score as bwv846 } from '../etudes/data/bach-bwv846'
import { score as bwv999 } from '../etudes/data/bach-bwv999'
import { score as pathetique } from '../etudes/data/beethoven-13-2'
import { score as moonlight } from '../etudes/data/beethoven-27-2'
import { score as furElise } from '../etudes/data/beethoven-woo59'
import { score as chopin20 } from '../etudes/data/chopin-28-20'
import { score as chopin4 } from '../etudes/data/chopin-28-4'
import { score as chopin6 } from '../etudes/data/chopin-28-6'
import { score as chopin7 } from '../etudes/data/chopin-28-7'
import { score as entertainer } from '../etudes/data/joplin-entertainer'
import { score as gymnopedie } from '../etudes/data/satie-gymnopedie-1'
import { etude } from '../etudes/part'
import type { Song } from '../songs/song'

export const PRELUDE_C = etude(bwv846, {
  title: 'Do Majör Prelüd',
  original: 'Präludium in C, BWV 846',
  origin: 'Johann Sebastian Bach (1685–1750), İyi Düzenlenmiş Klavye, 1. kitap, 1722',
  fact: 'Her ölçüsü tek bir akor: Bach akoru aynı figürle iki kez yukarı doğru çalar. 1853’te Charles Gounod üstüne bir ezgi yazdı; bugün “Ave Maria” diye bilinen şarkı budur.',
  bpm: 66,
})

export const FUR_ELISE = etude(furElise, {
  title: 'Elise İçin',
  original: 'Für Elise, WoO 59',
  origin: 'Ludwig van Beethoven (1770–1827), 1810; ölümünden sonra, 1867’de yayımlandı',
  fact: 'Elise’in kim olduğu bilinmiyor. Notayı yayımlayan Ludwig Nohl el yazısını yanlış okumuş olabilir; bazı araştırmacılara göre parça Therese Malfatti için yazıldı.',
  bpm: 66,
})

export const PRELUDE_CM = etude(chopin20, {
  title: 'Do Minör Prelüd',
  original: 'Prélude, Op. 28 No. 20',
  origin: 'Frédéric Chopin (1810–1849), 24 Prelüd, 1839',
  fact: 'Yalnız 13 ölçü ve her vuruşta bir akor: ağır, kararlı adımlarına “cenaze marşı” denir. Busoni ve Rachmaninov bu prelüdün üstüne çeşitlemeler yazdı.',
  bpm: 46,
})

export const LUTE_PRELUDE = etude(bwv999, {
  title: 'Do Minör Küçük Prelüd',
  original: 'Präludium in c, BWV 999',
  origin:
    'Johann Sebastian Bach (1685–1750), lavta için, yaklaşık 1720; gitar dizgisinden Do minöre ve piyanoya uyarlandı',
  fact: 'Lavta için yazıldı; bugün gitarcıların ve piyanistlerin sevdiği küçük prelüdlerden biri. Bas uzun süre aynı notada kalır (org noktası), üstündeki akorlar değişir.',
  bpm: 80,
})

export const GYMNOPEDIE = etude(gymnopedie, {
  title: 'Birinci Gymnopédie',
  original: 'Gymnopédie No. 1',
  origin: 'Erik Satie (1866–1925), Üç Gymnopédie, 1888',
  fact: 'Adı, eski Sparta’da gençlerin dans ettiği bir yaz şenliğinden (gymnopaedia) gelir. Claude Debussy birinci ve üçüncü Gymnopédie’yi orkestra için düzenledi.',
  bpm: 72,
})

export const ENTERTAINER = etude(entertainer, {
  title: 'Şovmen',
  original: 'The Entertainer',
  origin: 'Scott Joplin (yaklaşık 1868–1917), ragtime, 1902',
  fact: 'Joplin’e “ragtime’ın kralı” denir. Bu parça 1973’te The Sting filminde kullanılınca dünya çapında yeniden ünlendi.',
  bpm: 76,
})

export const PATHETIQUE = etude(pathetique, {
  title: 'Patetik Sonat, 2. bölüm',
  original: 'Sonate pathétique, Op. 13: Adagio cantabile',
  origin: 'Ludwig van Beethoven (1770–1827), 1798',
  fact: '“Pathétique” adını yayıncı koydu, Beethoven de beğendi. Ağır bölümde ezgi sağ elin üst parmaklarında; aynı elin alt parmakları iç seste akoru kırık kırık çalar.',
  bpm: 40,
})

export const PRELUDE_EM = etude(chopin4, {
  title: 'Mi Minör Prelüd',
  original: 'Prélude, Op. 28 No. 4',
  origin: 'Frédéric Chopin (1810–1849), 24 Prelüd, 1839',
  fact: 'Sağ elde uzun notalı tek bir ezgi; sol el her vuruşta akoru yeniden basar ve akorlar yarım ses yarım ses kayar. Chopin’in cenazesinde org ile çalındı.',
  bpm: 54,
})

export const PRELUDE_BM = etude(chopin6, {
  title: 'Si Minör Prelüd',
  original: 'Prélude, Op. 28 No. 6',
  origin: 'Frédéric Chopin (1810–1849), 24 Prelüd, 1839',
  fact: 'Burada ezgi sol elde, sağ el akorları tekrarlar. Mi Minör Prelüd ile birlikte Chopin’in cenazesinde çalındı.',
  bpm: 60,
})

export const PRELUDE_A = etude(chopin7, {
  title: 'La Majör Prelüd',
  original: 'Prélude, Op. 28 No. 7',
  origin: 'Frédéric Chopin (1810–1849), 24 Prelüd, 1839',
  fact: 'Yalnız on altı ölçü: bir mazurka ritmiyle, her iki ölçüde bir akor. Dominant (Mi7) ile tonik (La) arasında gidip gelir.',
  bpm: 66,
})

/**
 * The only score not in the Public Domain: Mutopia has the Moonlight Sonata for piano only in Stewart Holmes's
 * typesetting under CC BY-SA 2.5 (Serhan approved it, 2026-12-30). The typesetter and licence are named on the
 * piece wherever it is shown; its data file is shared under the same licence.
 */
export const MOONLIGHT = etude(moonlight, {
  title: 'Ay Işığı Sonatı, 1. bölüm',
  original: 'Sonata quasi una fantasia, Op. 27 No. 2: Adagio sostenuto',
  origin:
    'Ludwig van Beethoven (1770–1827), 1801; nota dizgisi Stewart Holmes, Mutopia Projesi (CC BY-SA 2.5 lisansıyla)',
  fact: '“Ay Işığı” adını Beethoven koymadı: ölümünden sonra eleştirmen Ludwig Rellstab ilk bölümü Luzern Gölü’nde ay ışığına benzetti. Sağ el baştan sona üçleme arpejleri çalar.',
  bpm: 96,
})

export const READING_PIECES: Song[] = [
  PRELUDE_C,
  FUR_ELISE,
  PRELUDE_CM,
  LUTE_PRELUDE,
  GYMNOPEDIE,
  ENTERTAINER,
  PATHETIQUE,
  PRELUDE_EM,
  PRELUDE_BM,
  PRELUDE_A,
  MOONLIGHT,
]

/** A piece by its score id: the Atölye's own or one of the Etüt Kitaplığı. */
export const findPiece = (id: string): Song | undefined =>
  READING_PIECES.find((p) => p.id === id) ?? ETUDE_PIECES.find((p) => p.id === id)
