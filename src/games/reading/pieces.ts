// The pieces the Akor Okuma Atölyesi reads chords from that are not in the
// Etüt Kitaplığı (imported from the Mutopia Project, all Public Domain, by
// scripts/etudes/import.mjs; Für Elise only its first 23 bars), and the
// lookup of any piece by its score id.

import { ETUDE_PIECES } from '../etudes/catalog'
import { score as bwv846 } from '../etudes/data/bach-bwv846'
import { score as furElise } from '../etudes/data/beethoven-woo59'
import { score as chopin20 } from '../etudes/data/chopin-28-20'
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

export const READING_PIECES: Song[] = [PRELUDE_C, FUR_ELISE, PRELUDE_CM]

/** A piece by its score id: the Atölye's own or one of the Etüt Kitaplığı. */
export const findPiece = (id: string): Song | undefined =>
  READING_PIECES.find((p) => p.id === id) ?? ETUDE_PIECES.find((p) => p.id === id)
