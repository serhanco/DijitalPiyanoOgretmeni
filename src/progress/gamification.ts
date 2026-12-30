// Pure rules for XP, levels, streaks and badges. No storage, no React.

import type { Ghost } from './ghost'
import type { LessonKind } from '../games/noteHunter/lessons'

export const XP_PER_FIRST_TRY = 2
export const XP_LESSON_COMPLETE = 10
export const XP_PERFECT_BONUS = 10
export const XP_SPEED_BONUS = 5
/** Average reaction under this (with high accuracy) earns the speed bonus. */
export const SPEED_BONUS_MS = 1500
export const DEFAULT_DAILY_GOAL = 30
export const HEARTS_PER_LESSON = 5
export const XP_BOSS_BONUS = 30
/** Yerleştirme sınavı, once it is finished. */
export const XP_PLACEMENT = 20
/** Altın balon / altın müşteri played right on the first try. */
export const XP_GOLDEN = 5

export interface LessonOutcome {
  lessonId: string
  /** Hayalet: the run, kept to race next time when it beats the one kept. */
  ghost?: Ghost
  /** The lesson's kind (quests count games, songs...). Defaults to 'drill'. */
  kind?: LessonKind
  total: number
  firstTry: number
  accuracy: number
  avgReactionMs: number | null
  stars: number
  /** True when the lesson ended because the hearts ran out. */
  failed: boolean
  /** Rhythm lessons: `firstTry` counts notes played on the beat (and rests kept). */
  rhythm?: boolean
  /** Tempo merdiveni: every round passed, so the starting tempo went up. */
  tempoRaised?: boolean
  /** Theory lessons: `firstTry` counts quiz answers. */
  quiz?: boolean
  /** Chord lessons: `firstTry` counts chords. */
  chords?: boolean
  /** Kulak Dedektifi: `firstTry` counts cases solved at the first answer. */
  ear?: boolean
  /** Şarkı Hafızası: the last run (the joined phrases or the whole song) was played without a mistake. */
  songLearned?: boolean
  /** Nota Şelalesi: the mode played and the hands. */
  song?: 'wait' | 'tempo'
  songHands?: 'right' | 'left' | 'both'
  /** Chord lessons: every chord played had its notes within TOGETHER_MS (at least five chords). */
  allTogether?: boolean
  /** Arcade games: no target got away (no invader landed, no dish burnt). */
  noneMissed?: boolean
  /** Unit boss: beaten or not. */
  boss?: { defeated: boolean }
  /** Oyun Salonu: the game's score (points, or the timing in percent) and its longest run. */
  salon?: { score: number; combo: number }
  /** Altın balonlar / müşteriler played right on the first try. */
  golden?: number
  /** Yerleştirme sınavı: a fixed reward instead of XP per answer (a long test must not tip the league). */
  placement?: boolean
  /** Dokunuş: how each touch topic went (topic id → accuracy), whether it was measured, and a dragon never woken. */
  touch?: { measured: boolean; topics: Record<string, number>; calm?: boolean }
  /** Günün Deşifresi: the level, and whether it was today's piece. */
  sight?: { level: number; daily: boolean }
  /** Akor Postası: the longest run of envelopes in the right box, chords read, and whether it was Hızlı Okuma. */
  post?: { streak: number; read: number; sprint: boolean }
}

export interface XpLine {
  label: string
  xp: number
}

export function xpFor(outcome: LessonOutcome): XpLine[] {
  if (outcome.placement) return [{ label: 'Yerleştirme sınavı', xp: XP_PLACEMENT }]
  const label = outcome.rhythm
    ? 'Vuruşunda çalınan notalar'
    : outcome.chords
      ? 'İlk denemede doğru akorlar'
      : outcome.ear
        ? 'İlk cevapta çözülen vakalar'
        : outcome.post
          ? 'İlk bakışta doğru kutudaki zarflar'
          : outcome.quiz
            ? 'İlk denemede doğru cevaplar'
            : outcome.song === 'wait'
              ? 'Şelalede ilk denemede doğru basılanlar'
              : 'İlk denemede doğru notalar'
  const lines: XpLine[] = [{ label, xp: outcome.firstTry * XP_PER_FIRST_TRY }]
  if (outcome.golden)
    lines.push({ label: outcome.post ? 'Altın zarflar' : 'Altın hedefler', xp: outcome.golden * XP_GOLDEN })
  if (outcome.failed) return lines
  lines.push({ label: 'Ders tamamlandı', xp: XP_LESSON_COMPLETE })
  if (outcome.boss?.defeated) lines.push({ label: 'Boss yenildi', xp: XP_BOSS_BONUS })
  if (outcome.accuracy === 1) lines.push({ label: 'Hatasız ders', xp: XP_PERFECT_BONUS })
  if (outcome.accuracy >= 0.9 && outcome.avgReactionMs !== null && outcome.avgReactionMs < SPEED_BONUS_MS) {
    lines.push({ label: 'Hız bonusu', xp: XP_SPEED_BONUS })
  }
  return lines
}

export const sumXp = (lines: XpLine[]) => lines.reduce((n, l) => n + l.xp, 0)

/** XP needed to go from `level` to `level + 1`. Grows gently. */
export function xpForNextLevel(level: number): number {
  return 50 + (level - 1) * 25
}

export function levelFromXp(totalXp: number): { level: number; intoLevel: number; needed: number } {
  let level = 1
  let rest = totalXp
  while (rest >= xpForNextLevel(level)) {
    rest -= xpForNextLevel(level)
    level++
  }
  return { level, intoLevel: rest, needed: xpForNextLevel(level) }
}

/** Local calendar day as YYYY-MM-DD. */
export function dayKey(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function daysBetween(a: string, b: string): number {
  const [ay, am, ad] = a.split('-').map(Number)
  const [by, bm, bd] = b.split('-').map(Number)
  return Math.round((Date.UTC(by, bm - 1, bd) - Date.UTC(ay, am - 1, ad)) / 86_400_000)
}

export interface Streak {
  count: number
  best: number
  lastDay: string | null
}

/** Streak after practising on `today`. */
export function extendStreak(streak: Streak, today: string): Streak {
  if (streak.lastDay === today) return streak
  const gap = streak.lastDay ? daysBetween(streak.lastDay, today) : Infinity
  const count = gap === 1 ? streak.count + 1 : 1
  return { count, best: Math.max(streak.best, count), lastDay: today }
}

/** Streak as it should be displayed on `today` (0 once a day was missed). */
export function currentStreak(streak: Streak, today: string): number {
  if (!streak.lastDay) return 0
  return daysBetween(streak.lastDay, today) <= 1 ? streak.count : 0
}

export interface BadgeContext {
  totalXp: number
  streak: number
  lessonsCompleted: number
  outcome: LessonOutcome
  /** Lesson ids with 3 stars, after this lesson. */
  threeStarLessons: string[]
  allTrebleLessonIds: string[]
  allBassLessonIds: string[]
  allScaleLessonIds?: string[]
  allChordLessonIds?: string[]
  /** Unit bosses beaten so far (this lesson included) and how many there are. */
  bossesDefeated?: number
  bossCount?: number
  /** This lesson finished the weekly challenge. */
  weeklyDone?: boolean
  /** Key units (Tonlar yolculuğu) with every lesson starred, this lesson included. */
  keyUnitsDone?: string[]
  /** Etüt Kitaplığı levels with every lesson starred, this lesson included. */
  etudeLevelsDone?: number[]
  /** Days the Günün Deşifresi was played, this lesson included. */
  sightDays?: number
  /** Akor Okuma Atölyesi levels with every lesson starred, this lesson included. */
  readingLevelsDone?: number[]
  /** Akor Okuma Atölyesi lessons with a star, this lesson included. */
  readingStarred?: string[]
}

/** The key units with sharps and with flats, as unit ids. */
const SHARP_KEY_UNITS = ['key-g', 'key-d', 'key-a', 'key-e', 'key-b', 'key-fs']
const FLAT_KEY_UNITS = ['key-f', 'key-bb', 'key-eb', 'key-ab', 'key-db']
const allDone = (ids: string[], c: BadgeContext) => ids.every((id) => c.keyUnitsDone?.includes(id))
const levelsDone = (levels: number[], c: BadgeContext) => levels.every((l) => c.etudeLevelsDone?.includes(l))

export interface Badge {
  id: string
  title: string
  description: string
  icon: string
  earned: (c: BadgeContext) => boolean
}

export const BADGES: Badge[] = [
  {
    id: 'first-lesson',
    title: 'İlk Nota',
    description: 'İlk dersini tamamla',
    icon: '🎵',
    earned: (c) => c.lessonsCompleted >= 1,
  },
  {
    id: 'perfect',
    title: 'Kusursuz',
    description: 'Bir dersi hiç hata yapmadan bitir',
    icon: '💎',
    earned: (c) => !c.outcome.failed && c.outcome.accuracy === 1,
  },
  {
    id: 'speedy',
    title: 'Şimşek Parmaklar',
    description: '%90 üstü doğrulukla ortalama 1 saniyenin altında yanıt ver',
    icon: '⚡',
    earned: (c) => !c.outcome.failed && c.outcome.accuracy >= 0.9 && (c.outcome.avgReactionMs ?? Infinity) < 1000,
  },
  {
    id: 'metronome',
    title: 'Metronom Gibi',
    description: 'Bir ritim dersini %90 üstü zamanlamayla bitir',
    icon: '🥁',
    earned: (c) => c.outcome.lessonId.startsWith('rhythm') && !c.outcome.failed && c.outcome.accuracy >= 0.9,
  },
  { id: 'streak-3', title: 'Isınıyoruz', description: '3 günlük seri yap', icon: '🔥', earned: (c) => c.streak >= 3 },
  { id: 'streak-7', title: 'Bir Hafta', description: '7 günlük seri yap', icon: '🏅', earned: (c) => c.streak >= 7 },
  { id: 'xp-100', title: 'Yüzlük', description: '100 XP topla', icon: '⭐', earned: (c) => c.totalXp >= 100 },
  { id: 'xp-500', title: 'Beş Yüz', description: '500 XP topla', icon: '🌟', earned: (c) => c.totalXp >= 500 },
  {
    id: 'lessons-10',
    title: 'Çalışkan',
    description: '10 ders tamamla',
    icon: '📚',
    earned: (c) => c.lessonsCompleted >= 10,
  },
  {
    id: 'treble-master',
    title: 'Sol Anahtarı Ustası',
    description: 'Sol anahtarındaki tüm dersleri 3 yıldızla bitir',
    icon: '🎼',
    earned: (c) => c.allTrebleLessonIds.every((id) => c.threeStarLessons.includes(id)),
  },
  {
    id: 'bass-master',
    title: 'Fa Anahtarı Ustası',
    description: 'Fa anahtarındaki tüm dersleri 3 yıldızla bitir',
    icon: '🎹',
    earned: (c) => c.allBassLessonIds.length > 0 && c.allBassLessonIds.every((id) => c.threeStarLessons.includes(id)),
  },
  {
    id: 'first-octave',
    title: 'İlk Oktav',
    description: 'Başlangıç ünitesinde sekiz notanın hepsini 2 yıldızla öğren',
    icon: '🎹',
    earned: (c) => c.outcome.lessonId === 'basics-notes-4' && !c.outcome.failed && c.outcome.stars >= 2,
  },
  {
    id: 'two-hands',
    title: 'İki El Bir Arada',
    description: 'İki elle çalınan bir dersi 2 yıldızla bitir',
    icon: '🙌',
    earned: (c) => c.outcome.lessonId.startsWith('grand-hands') && !c.outcome.failed && c.outcome.stars >= 2,
  },
  {
    id: 'bartender',
    title: 'Usta Barmen',
    description: 'Nota Barmeni oyununu %90 üstü doğrulukla bitir',
    icon: '🍹',
    earned: (c) => c.outcome.lessonId.startsWith('grand-bar') && !c.outcome.failed && c.outcome.accuracy >= 0.9,
  },
  {
    id: 'scale-climber',
    title: 'Merdiven Tırmanıcısı',
    description: 'Bir Gam Merdiveni dersini %90 üstü zamanlamayla bitir',
    icon: '🪜',
    earned: (c) => c.outcome.lessonId.startsWith('scale-ladder') && !c.outcome.failed && c.outcome.accuracy >= 0.9,
  },
  {
    id: 'memory',
    title: 'Fil Hafızası',
    description: 'Bir Melodi Hafızası dersini 3 yıldızla bitir',
    icon: '🐘',
    earned: (c) => c.outcome.lessonId.startsWith('scale-memory') && !c.outcome.failed && c.outcome.stars >= 3,
  },
  {
    id: 'tempo-up',
    title: 'Hız Treni',
    description: 'Bir Tempo Merdiveni’nin bütün turlarını geç ve tempoyu yükselt',
    icon: '🚄',
    earned: (c) => !!c.outcome.tempoRaised,
  },
  {
    id: 'chef',
    title: 'Akor Şefi',
    description: 'Bir Akor Aşçısı dersini %90 üstü doğrulukla bitir',
    icon: '👨‍🍳',
    earned: (c) => c.outcome.lessonId.startsWith('chord-chef') && !c.outcome.failed && c.outcome.accuracy >= 0.9,
  },
  {
    id: 'space',
    title: 'Uzay Kahramanı',
    description: 'Uzay Savunması’nda hiç can kaybetmeden bütün istilacıları vur',
    icon: '🛸',
    earned: (c) => c.outcome.lessonId.startsWith('chord-space') && !c.outcome.failed && !!c.outcome.noneMissed,
  },
  {
    id: 'surfer',
    title: 'Sörf Ustası',
    description: 'Bir Arpej Sörfü dersini %90 üstü zamanlamayla bitir',
    icon: '🏄',
    earned: (c) => c.outcome.lessonId.startsWith('surf') && !c.outcome.failed && c.outcome.accuracy >= 0.9,
  },
  {
    id: 'together',
    title: 'Tek Hamlede',
    description: 'Bir akor dersinde bütün akorların notalarına aynı anda bas',
    icon: '🤲',
    earned: (c) => !c.outcome.failed && !!c.outcome.allTogether,
  },
  {
    id: 'chord-master',
    title: 'Akor Ustası',
    description: 'Akorlar ünitesindeki tüm dersleri 3 yıldızla bitir',
    icon: '👑',
    earned: (c) => !!c.allChordLessonIds?.length && c.allChordLessonIds.every((id) => c.threeStarLessons.includes(id)),
  },
  {
    id: 'scale-master',
    title: 'Gam Ustası',
    description: 'Gamlar ünitesindeki tüm dersleri 3 yıldızla bitir',
    icon: '🏆',
    earned: (c) => !!c.allScaleLessonIds?.length && c.allScaleLessonIds.every((id) => c.threeStarLessons.includes(id)),
  },
  {
    id: 'sharp-ear',
    title: 'Keskin Kulak',
    description: 'Bir aralık dersini 3 yıldızla bitir',
    icon: '👂',
    earned: (c) => c.outcome.lessonId.startsWith('ear-int') && !c.outcome.failed && c.outcome.stars >= 3,
  },
  {
    id: 'detective',
    title: 'Baş Dedektif',
    description: 'Büyük Vaka’yı 3 yıldızla çöz',
    icon: '🕵️',
    earned: (c) => c.outcome.lessonId === 'ear-final' && !c.outcome.failed && c.outcome.stars >= 3,
  },
  {
    id: 'song-memory',
    title: 'Şarkı Hafızası',
    description: 'Şarkı Hafızası’nda bir şarkının son dizisini hatasız, ezberden çal',
    icon: '🎶',
    earned: (c) => !c.outcome.failed && !!c.outcome.songLearned,
  },
  {
    id: 'first-song',
    title: 'İlk Şarkım',
    description: 'Nota Şelalesi’nde bir şarkıyı baştan sona çal',
    icon: '🌊',
    earned: (c) => !!c.outcome.song && !c.outcome.failed && c.outcome.stars >= 1,
  },
  {
    id: 'two-hand-song',
    title: 'İki Elle Şarkı',
    description: 'Bir şarkıyı iki elle, ritimli modda 3 yıldızla çal',
    icon: '🙌',
    earned: (c) =>
      c.outcome.song === 'tempo' && c.outcome.songHands === 'both' && !c.outcome.failed && c.outcome.stars >= 3,
  },
  {
    id: 'concert',
    title: 'Konser Piyanisti',
    description: 'Konser’i 3 yıldızla bitir',
    icon: '🎹',
    earned: (c) => c.outcome.lessonId === 'song-concert' && !c.outcome.failed && c.outcome.stars >= 3,
  },
  {
    id: 'boss-hunter',
    title: 'Boss Avcısı',
    description: 'Bir ünite boss’unu yen',
    icon: '👾',
    earned: (c) => !!c.outcome.boss?.defeated,
  },
  {
    id: 'boss-master',
    title: 'Boss Ustası',
    description: 'Bütün ünite boss’larını yen',
    icon: '🐉',
    earned: (c) => !!c.bossCount && (c.bossesDefeated ?? 0) >= c.bossCount,
  },
  {
    id: 'sharp-explorer',
    title: 'Diyez Kâşifi',
    description: 'Diyezli altı tonun ünitelerini bitir (Sol’dan Fa#’ya)',
    icon: '♯',
    earned: (c) => allDone(SHARP_KEY_UNITS, c),
  },
  {
    id: 'flat-master',
    title: 'Bemol Ustası',
    description: 'Bemollü beş tonun ünitelerini bitir (Fa’dan Re♭’ye)',
    icon: '♭',
    earned: (c) => allDone(FLAT_KEY_UNITS, c),
  },
  {
    id: 'circle',
    title: 'Çemberi Tamamladın',
    description: 'Beşliler çemberinin on iki ton ünitesini bitir',
    icon: '🎡',
    earned: (c) => allDone(['key-c', ...SHARP_KEY_UNITS, ...FLAT_KEY_UNITS], c),
  },
  {
    id: 'five-finger',
    title: 'Beş Parmak',
    description: 'Etüt Kitaplığı’nda beş parmak pozisyonu seviyesini bitir',
    icon: '🖐️',
    earned: (c) => levelsDone([1], c),
  },
  {
    id: 'hanon',
    title: 'Hanon Çırağı',
    description: 'Hanon’un ilk on alıştırmasının seviyesini bitir',
    icon: '🏋️',
    earned: (c) => levelsDone([5], c),
  },
  {
    id: 'storyteller',
    title: 'Hikâye Anlatıcısı',
    description: 'Burgmüller’in iki seviyesini bitir',
    icon: '📖',
    earned: (c) => levelsDone([6, 7], c),
  },
  {
    id: 'bookworm',
    title: 'Kitap Kurdu',
    description: 'Etüt Kitaplığı’nın bütün seviyelerini bitir',
    icon: '📚',
    earned: (c) => levelsDone([1, 2, 3, 4, 5, 6, 7, 8], c),
  },
  {
    id: 'chord-eye',
    title: 'Akor Gözü',
    description: 'Akor Okuma Atölyesi’nde Çevrimler seviyesini bitir',
    icon: '👓',
    earned: (c) => !!c.readingLevelsDone?.includes(3),
  },
  {
    id: 'pattern-hunter',
    title: 'Kalıp Avcısı',
    description: 'Akor Okuma Atölyesi’nde Eşlik Kalıpları seviyesini bitir',
    icon: '🎯',
    earned: (c) => !!c.readingLevelsDone?.includes(5),
  },
  {
    id: 'colour-master',
    title: 'Renk Ustası',
    description: 'Akor Okuma Atölyesi’nde Renkli Akorlar seviyesini bitir',
    icon: '🌈',
    earned: (c) => !!c.readingLevelsDone?.includes(9),
  },
  {
    id: 'bach-reader',
    title: 'Bach Okuru',
    description: 'Bach’ın iki prelüdünün (BWV 846 ve 999) akor haritasını çıkar',
    icon: '🎼',
    earned: (c) => ['read-10-1', 'read-10-2'].every((id) => c.readingStarred?.includes(id)),
  },
  {
    id: 'postman',
    title: 'Postacı',
    description: 'Akor Postası’nda 30 zarfı üst üste ilk bakışta doğru kutuya at',
    icon: '📮',
    earned: (c) => !!c.outcome.post && !c.outcome.post.sprint && c.outcome.post.streak >= 30,
  },
  {
    id: 'light-speed',
    title: 'Işık Hızı',
    description: 'Hızlı Okuma’da 60 saniyede 25 akor oku',
    icon: '⚡',
    earned: (c) => !!c.outcome.post?.sprint && c.outcome.post.read >= 25,
  },
  {
    id: 'week-star',
    title: 'Haftanın Yıldızı',
    description: 'Bir haftalık meydan okumayı tamamla',
    icon: '🏵️',
    earned: (c) => !!c.weeklyDone,
  },
  // Dokunuş and deşifre (phase 18)
  {
    id: 'whisper',
    title: 'Fısıltı Ustası',
    description: 'Uyuyan Ejderha’yı hiç uyandırmadan hazinenin hepsini al (piyanoyla)',
    icon: '🐉',
    earned: (c) =>
      !c.outcome.failed && !!c.outcome.touch?.measured && !!c.outcome.touch.calm && c.outcome.accuracy >= 0.9,
  },
  {
    id: 'pedal-master',
    title: 'Pedal Ustası',
    description: 'Bağlı pedalı bir derste %90 doğru değiştir',
    icon: '🦶',
    earned: (c) => !c.outcome.failed && (c.outcome.touch?.topics['pedal-legato'] ?? 0) >= 0.9,
  },
  {
    id: 'staccato',
    title: 'Kesik Kesik',
    description: 'Staccato notaları bir derste %90 doğru çal',
    icon: '🦘',
    earned: (c) => !c.outcome.failed && (c.outcome.touch?.topics.staccato ?? 0) >= 0.9,
  },
  {
    id: 'brave-reader',
    title: 'Gözü Pek Okuyucu',
    description: 'Günün Deşifresi’ni yedi ayrı gün çal',
    icon: '👀',
    earned: (c) => (c.sightDays ?? 0) >= 7,
  },
  // Arkadaşlar (phase 17): given outside lessons (profile.socialReward / giveBadge).
  {
    id: 'first-friend',
    title: 'İlk Arkadaş',
    description: 'Bir arkadaşını davet kodunla ekle',
    icon: '👋',
    earned: () => false,
  },
  {
    id: 'team-player',
    title: 'Takım Oyuncusu',
    description: 'Bir arkadaşınla ortak haftalık görevi bitir',
    icon: '🤝',
    earned: () => false,
  },
  {
    id: 'league-first',
    title: 'Ligin Birincisi',
    description: 'Haftalık arkadaş liginde birinci ol',
    icon: '🥇',
    earned: () => false,
  },
]

export function newlyEarnedBadges(ctx: BadgeContext, alreadyEarned: Iterable<string>): Badge[] {
  const have = new Set(alreadyEarned)
  return BADGES.filter((b) => !have.has(b.id) && b.earned(ctx))
}
