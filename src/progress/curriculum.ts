import { CHORD_LESSONS } from '../games/chords/lessons'
import { ETUDE_LESSONS } from '../games/etudes/lessons'
import { READING_LESSONS, READING_POSTS } from '../games/reading/lessons'
import { EAR_LESSONS } from '../games/ear/lessons'
import { BASS_LESSONS } from '../games/noteHunter/bassLessons'
import { HANDS_LESSONS } from '../games/noteHunter/handsLessons'
import { type NoteLesson, TREBLE_LESSONS } from '../games/noteHunter/lessons'
import { type Clef, fitKeyboard } from '../music/notes'
import { SCALE_LESSONS } from '../games/scales/lessons'
import { SONG_LESSONS } from '../games/songs/lessons'
import { RHYTHM2_LESSONS, RHYTHM_LESSONS } from '../rhythm/lessons'
import { BASICS_LESSONS } from '../games/theory/lessons'
import { BOSS_LESSONS } from '../games/boss/bosses'
import { TOUCH_LESSONS } from '../games/touch/lessons'
import { KEYS, keyColor, keyLessons, keyUnitId, keyUnitSubtitle, keyUnitTitle } from '../games/keys/units'
import type { QuestDef } from './quests'

export interface Unit {
  id: string
  title: string
  subtitle: string
  color: string
  lessons: NoteLesson[]
  /** Planned units are shown locked on the map. */
  comingSoon?: boolean
  /** Ends with a "weak notes" review built from the note statistics. */
  review?: boolean
  /** The unit opens once every lesson of this unit has a star. */
  requires?: string
}

/** Every unit after Başlangıç waits for it. */
const AFTER_BASICS = 'basics'

export const UNITS: Unit[] = [
  {
    id: 'basics',
    title: 'Başlangıç: Temeller',
    subtitle: 'Klavye, parmaklar, porte; notalar ikişer ikişer',
    color: '#ffc800',
    lessons: BASICS_LESSONS,
  },
  {
    id: 'treble',
    requires: AFTER_BASICS,
    title: 'Ünite 1: Sol Anahtarı',
    subtitle: 'Sağ elin notalarını tanı',
    color: '#58cc02',
    lessons: TREBLE_LESSONS,
    review: true,
  },
  {
    id: 'rhythm',
    requires: AFTER_BASICS,
    title: 'Ünite 2: Ritim 1, Temel Vuruş',
    subtitle: 'Dörtlük, ikilik, birlik ve es; her kalıp bir şarkıyla',
    color: '#ce82ff',
    lessons: RHYTHM_LESSONS,
  },
  {
    id: 'bass',
    requires: AFTER_BASICS,
    title: 'Ünite 3: Fa Anahtarı',
    subtitle: 'Sol elin notaları',
    color: '#1cb0f6',
    lessons: BASS_LESSONS,
    review: true,
  },
  {
    id: 'rhythm2',
    requires: AFTER_BASICS,
    title: 'Ünite 4: Ritim 2, Sekizlikler ve Noktalılar',
    subtitle: 'Sekizlik, üç dörtlük, noktalı notalar; her kalıp bir şarkıyla',
    color: '#a560e8',
    lessons: RHYTHM2_LESSONS,
  },
  {
    id: 'hands',
    requires: AFTER_BASICS,
    title: 'Ünite 5: İki El',
    subtitle: 'Büyük porte, Orta Do ve iki el birlikte',
    color: '#ff4b8b',
    lessons: HANDS_LESSONS,
  },
  {
    id: 'touch',
    requires: AFTER_BASICS,
    title: 'Ünite 6: Dokunuş',
    subtitle: 'Hafif ve güçlü, bağlı ve kesik, pedal',
    color: '#e0567a',
    lessons: TOUCH_LESSONS,
  },
  {
    id: 'scales',
    requires: AFTER_BASICS,
    title: 'Ünite 7: Gamlar',
    subtitle: 'Sağ el, sol el, iki el eş zamanlı',
    color: '#2bc4a8',
    lessons: SCALE_LESSONS,
  },
  {
    id: 'chords',
    requires: AFTER_BASICS,
    title: 'Ünite 8: Akorlar',
    subtitle: 'Üçlüler, çevrimler, arpejler',
    color: '#ff9600',
    lessons: CHORD_LESSONS,
  },
  {
    id: 'ear',
    requires: AFTER_BASICS,
    title: 'Ünite 9: Kulak Eğitimi',
    subtitle: 'Kulak Dedektifi: notalar, aralıklar, akor renkleri; şarkıları ezberden çal',
    color: '#8a5cf6',
    lessons: EAR_LESSONS,
  },
  {
    id: 'songs',
    requires: AFTER_BASICS,
    title: 'Ünite 10: Şarkılar',
    subtitle: 'Nota Şelalesi: önce tek el, sonra iki el; bekleyen mod ve ritimli mod',
    color: '#00a6a6',
    lessons: SONG_LESSONS,
  },
]

// Every unit ends with its boss.
for (const unit of UNITS) if (BOSS_LESSONS[unit.id]) unit.lessons = [...unit.lessons, BOSS_LESSONS[unit.id]]

/** The unit whose completion opens the first key unit. */
export const KEYS_AFTER = 'chords'

/**
 * Tonlar yolculuğu: a unit per key around the circle of fifths, each opened
 * by the one before (the first by the chords unit). Their bosses are built in.
 */
export const KEY_UNITS: Unit[] = KEYS.map((k, i) => ({
  id: keyUnitId(k),
  requires: i === 0 ? KEYS_AFTER : keyUnitId(KEYS[i - 1]),
  title: `Ünite ${UNITS.length + i}: ${keyUnitTitle(k)}`,
  subtitle: keyUnitSubtitle(k),
  color: keyColor(i),
  lessons: keyLessons(k, i),
}))
UNITS.push(...KEY_UNITS)

export const ALL_LESSONS: NoteLesson[] = UNITS.flatMap((u) => u.lessons)

export const BOSS_LESSON_IDS: string[] = ALL_LESSONS.filter((l) => l.kind === 'boss').map((l) => l.id)

/** A lesson of the map, the Etüt Kitaplığı or the Akor Okuma Atölyesi. */
export function findLesson(id: string): NoteLesson | undefined {
  return (
    ALL_LESSONS.find((l) => l.id === id) ??
    ETUDE_LESSONS.find((l) => l.id === id) ??
    READING_LESSONS.find((l) => l.id === id) ??
    READING_POSTS.find((l) => l.id === id)
  )
}

/** Lessons a unit can be finished without: the ones that need a real piano, and the short reading bridges. */
const skippable = (l: NoteLesson) => !!l.piano || !!l.bridge

/**
 * True when every lesson of the unit has at least one star. The boss is a bonus: it opens nothing. Lessons
 * that need a real piano (`piano`) and bridge lessons can be skipped, so they are not needed either.
 */
export function unitDone(unitId: string, bestStars: (id: string) => number): boolean {
  const unit = UNITS.find((u) => u.id === unitId)
  return !!unit && unit.lessons.every((l) => l.kind === 'boss' || skippable(l) || bestStars(l.id) >= 1)
}

/**
 * The stars the unlock rules see: a lesson the placement test opened (Yerleştirme sınavı) counts as
 * passed with one star. Only for opening lessons: stars, badges and finished units stay earned by playing.
 */
export function openStars(
  bestStars: (id: string) => number,
  placed: Record<string, number> | undefined,
): (id: string) => number {
  return (id) => Math.max(bestStars(id), placed?.[id] ? 1 : 0)
}

/**
 * The first lesson of a unit opens when the unit it requires is done (or when
 * the learner already has stars in the unit, so earlier progress stays open);
 * each next lesson opens once the one before it has a star. A lesson added in
 * front of ones the learner has already passed is open too, so new lessons
 * never lock old progress. A lesson that needs a real piano, or a bridge
 * lesson, opens with the one before it and never holds back the next.
 */
export function isUnlocked(lessonId: string, bestStars: (id: string) => number): boolean {
  for (const unit of UNITS) {
    const i = unit.lessons.findIndex((l) => l.id === lessonId)
    if (i === 0)
      return !unit.requires || unitDone(unit.requires, bestStars) || unit.lessons.some((l) => bestStars(l.id) >= 1)
    if (i > 0) {
      // Lessons that can be skipped are stepped over: the one before them opens what follows.
      let from = i - 1
      while (from > 0 && skippable(unit.lessons[from])) from--
      if (from === 0 && skippable(unit.lessons[0])) return isUnlocked(unit.lessons[0].id, bestStars)
      return unit.lessons.slice(from).some((l) => bestStars(l.id) >= 1)
    }
  }
  return false
}

export interface NoteScore {
  midi: number
  shown: number
  firstTry: number
}

/**
 * Pick the notes most worth reviewing: lowest first-try accuracy, with a
 * small prior so a note seen once and missed once does not dominate.
 */
export function weakestNotes(stats: NoteScore[], count: number): number[] {
  return [...stats]
    .filter((s) => s.shown > 0)
    .map((s) => ({ midi: s.midi, score: (s.firstTry + 1) / (s.shown + 2) }))
    .sort((a, b) => a.score - b.score || a.midi - b.midi)
    .slice(0, count)
    .map((s) => s.midi)
}

export const REVIEW_LESSON_ID = 'review'

/** A practice lesson built from the player's weakest notes, on their staff (or both staves). */
export function buildReviewLesson(clef: Clef | 'grand', notes: number[]): NoteLesson {
  return {
    id: REVIEW_LESSON_ID,
    title: 'Zayıf Notalar',
    description: 'En çok zorlandığın notalarla kısa bir tekrar',
    clef: clef === 'grand' ? 'treble' : clef,
    ...(clef === 'grand' && { grand: true }),
    notes,
    length: 15,
    keyboard: fitKeyboard(notes, { fromDo: true }),
  }
}

/** The map node a lesson is started from; the weak-notes lessons share an id, so their clef tells them apart. */
export function mapNodeOf(lesson: NoteLesson): string {
  return lesson.id === REVIEW_LESSON_ID ? `review-${lesson.grand ? 'grand' : lesson.clef}` : lesson.id
}

/** Quests are only picked for what the learner can play: a unit's quest needs the unit open, the boss quest a boss. */
export function questEligible(bestStars: (id: string) => number): (q: QuestDef) => boolean {
  return (q) => {
    if (!q.needs) return true
    if (q.needs === 'boss') return BOSS_LESSON_IDS.some((id) => isUnlocked(id, bestStars))
    const unit = UNITS.find((u) => u.id === q.needs)
    return !!unit && isUnlocked(unit.lessons[0].id, bestStars)
  }
}
