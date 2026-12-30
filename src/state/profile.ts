import { create } from 'zustand'
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware'
import { db } from '../progress/db'
import { TREBLE_LESSONS } from '../games/noteHunter/lessons'
import { BASS_LESSONS } from '../games/noteHunter/bassLessons'
import { CHORD_LESSONS } from '../games/chords/lessons'
import { SCALE_LESSONS } from '../games/scales/lessons'
import { ETUDE_LEVELS } from '../games/etudes/lessons'
import { READING_LESSONS, readingLevelsDone } from '../games/reading/lessons'
import {
  type Badge,
  DEFAULT_DAILY_GOAL,
  dayKey,
  extendStreak,
  levelFromXp,
  type LessonOutcome,
  newlyEarnedBadges,
  type Streak,
  sumXp,
  xpFor,
  type XpLine,
} from '../progress/gamification'
import {
  BOSS_LESSON_IDS,
  KEY_UNITS,
  openStars,
  questEligible,
  REVIEW_LESSON_ID,
  unitDone,
} from '../progress/curriculum'
import { PLACEMENT_LESSON_ID } from '../progress/placement'
import { nextPace, PACE_KINDS } from '../progress/adaptive'
import { MIX_LESSON_ID, MIX_XP } from '../progress/mix'
import { NEW_SIGHT, nextSight, SIGHT_DAILY_ID, type SightProgress } from '../games/sight/lessons'
import { isSalonId, nextRecord, type SalonRecord } from '../games/salon/salon'
import { type Costume, type CostumeId, newCostumes } from '../progress/wardrobe'
import { beatsGhost, type Ghost } from '../progress/ghost'
import {
  advanceQuests,
  dailyFor,
  type DailyQuests,
  type QuestStep,
  weeklyFor,
  type WeeklyQuest,
  weekKey,
} from '../progress/quests'

export interface LessonProgress {
  bestStars: number
  bestAccuracy: number
  plays: number
}

export interface Reward {
  xpLines: XpLine[]
  xpGained: number
  levelBefore: number
  levelAfter: number
  streak: number
  /** True when this lesson was the first practice of the day. */
  streakExtended: boolean
  dailyXp: number
  dailyGoal: number
  /** True when this lesson pushed the daily XP over the goal. */
  goalJustReached: boolean
  newBadges: Badge[]
  previousBestAccuracy: number | null
  /** XP of the lesson itself (the quest rewards are in `xpLines` and `xpGained` too). */
  lessonXp: number
  /** Quests this lesson moved on, the chest and the weekly challenge. */
  quests: { steps: QuestStep[]; chestOpened: boolean; weeklyDone: boolean }
  /** Arcade games: the lesson's pace before and after this game, when it changed. */
  pace?: { from: number; to: number }
  /** Oyun Salonu: the score, the record before this game and whether it was beaten. */
  record?: { score: number; combo: number; before: number; isNew: boolean }
  /** Kostüm dolabı: costumes this lesson opened (a level or a badge). */
  costumes?: Costume[]
  /** Hayalet: the ghost's score this run raced, and whether the run beat it. */
  ghost?: { before: number; beaten: boolean }
  /** Günün Deşifresi: the level before and after, the good days and whether today's play counted. */
  sight?: { from: number; to: number; good: number; counted: boolean }
}

/** Lessons that change every time keep no stars. */
const UNSCORED = [REVIEW_LESSON_ID, MIX_LESSON_ID, PLACEMENT_LESSON_ID, SIGHT_DAILY_ID]

interface ProfileState {
  totalXp: number
  streak: Streak
  daily: { day: string; xp: number }
  dailyGoal: number
  lessonsCompleted: number
  lessons: Record<string, LessonProgress>
  badges: Record<string, number>
  /** Today's quests and this week's challenge (picked when first needed). */
  quests: DailyQuests | null
  weekly: WeeklyQuest | null
  /** Arcade note games: the pace of each lesson (1 = as written), set by how the last games went. */
  pace: Record<string, number>
  /** Day key of the last Günün Karışımı that earned its bonus. */
  mixDay: string | null
  /** Week key of the last weekly summary the learner closed on the map. */
  weekSeen: string | null
  /** Oyun Salonu: the record of each game with each skill, by its lesson id. */
  salon: Record<string, SalonRecord>
  /** Hayalet: the best run of each Salon game and beat game, by lesson id. */
  ghosts: Record<string, Ghost>
  /** Kostüm dolabı: the costume Notiş wears, or none. */
  costume: CostumeId | null
  /** Arkadaşlar: the week whose shared quest chest and league medal were given. */
  social: { pairWeek: string | null; medalWeek: string | null }
  /** Yerleştirme sınavı: the lessons it opened (lesson id → when), passed for the unlock rules but without stars. */
  placed: Record<string, number>
  /** Günün Deşifresi: the level and the good days towards the next one. */
  sight: SightProgress
  /** Opens lessons after a placement test; lessons opened before keep their date. */
  place: (lessonIds: string[], now?: Date) => void
  /**
   * A friends reward (the shared quest's chest, last week's league medal), once per week: adds the XP to the
   * total and today's XP and gives the badge. False when it was given already.
   */
  socialReward: (kind: 'pair' | 'medal', week: string, xp: number, badge?: string, now?: Date) => boolean
  /** A badge earned outside a lesson (the first friend). */
  giveBadge: (id: string, now?: Date) => void
  setCostume: (id: CostumeId | null) => void
  closeWeekSummary: (week: string) => void
  /** Picks today's quests and this week's challenge when they are not picked yet. */
  ensureQuests: (now?: Date) => void
  /** `save: false` (a test finish) works the reward out without keeping it. */
  completeLesson: (outcome: LessonOutcome, now?: Date, save?: boolean) => Reward
  setDailyGoal: (xp: number) => void
}

/**
 * Writes wait until the saved profile has been read once. A change made before that (today's quests picked
 * while the map first renders) would otherwise write an empty profile over the saved progress; the read then
 * fills the store, but the database kept the empty one until the next change.
 */
let hydrated = false

/** zustand storage backed by the IndexedDB key/value table. */
const idbStorage: StateStorage = {
  getItem: async (key) => (await db.kv.get(key))?.value ?? null,
  setItem: async (key, value) => {
    if (!hydrated) return
    await db.kv.put({ key, value })
  },
  removeItem: async (key) => {
    await db.kv.delete(key)
  },
}

export const useProfile = create<ProfileState>()(
  persist(
    (set, get) => ({
      totalXp: 0,
      streak: { count: 0, best: 0, lastDay: null },
      daily: { day: '', xp: 0 },
      dailyGoal: DEFAULT_DAILY_GOAL,
      lessonsCompleted: 0,
      lessons: {},
      badges: {},
      quests: null,
      weekly: null,
      pace: {},
      mixDay: null,
      sight: NEW_SIGHT,
      weekSeen: null,
      salon: {},
      ghosts: {},
      costume: null,
      social: { pairWeek: null, medalWeek: null },
      placed: {},

      place(lessonIds, now = new Date()) {
        const placed = { ...get().placed }
        for (const id of lessonIds) placed[id] ??= now.getTime()
        set({ placed })
      },
      socialReward(kind, week, xp, badge, now = new Date()) {
        const s = get()
        const field = kind === 'pair' ? 'pairWeek' : 'medalWeek'
        if (s.social[field] === week) return false
        const today = dayKey(now)
        set({
          social: { ...s.social, [field]: week },
          totalXp: s.totalXp + xp,
          daily: { day: today, xp: (s.daily.day === today ? s.daily.xp : 0) + xp },
          ...(badge && !s.badges[badge] && { badges: { ...s.badges, [badge]: now.getTime() } }),
        })
        return true
      },
      giveBadge(id, now = new Date()) {
        const s = get()
        if (!s.badges[id]) set({ badges: { ...s.badges, [id]: now.getTime() } })
      },

      setCostume: (id) => set({ costume: id }),
      closeWeekSummary: (week) => set({ weekSeen: week }),

      ensureQuests(now = new Date()) {
        // Before the saved profile is read, its quests are not known yet: pick them once it is.
        if (!useProfile.persist.hasHydrated()) {
          const off = useProfile.persist.onFinishHydration(() => {
            off()
            get().ensureQuests(now)
          })
          return
        }
        const s = get()
        const eligible = questEligible(openStars((id) => s.lessons[id]?.bestStars ?? 0, s.placed))
        const quests = dailyFor(s.quests, dayKey(now), eligible)
        const weekly = weeklyFor(s.weekly, weekKey(now), eligible)
        if (quests !== s.quests || weekly !== s.weekly) set({ quests, weekly })
      },

      completeLesson(outcome, now = new Date(), save = true) {
        const s = get()
        const today = dayKey(now)
        // The first mix finished each day earns a bonus.
        const mixBonus =
          outcome.lessonId === MIX_LESSON_ID && !outcome.failed && outcome.total > 0 && s.mixDay !== today
        const lessonLines = [...xpFor(outcome), ...(mixBonus ? [{ label: 'Günün karışımı', xp: MIX_XP }] : [])]
        const lessonXp = sumXp(lessonLines)

        const sightBefore = s.sight ?? NEW_SIGHT
        const sightNext = outcome.sight?.daily
          ? nextSight(sightBefore, outcome.accuracy, outcome.failed, today)
          : sightBefore

        const streak = extendStreak(s.streak, today)
        const dailyBefore = s.daily.day === today ? s.daily.xp : 0

        const prev = s.lessons[outcome.lessonId]
        const lessons = { ...s.lessons }
        // The review lesson and the mix change every time, so they keep no stars; Salon games keep a record instead.
        const salonGame = isSalonId(outcome.lessonId)
        if (!UNSCORED.includes(outcome.lessonId) && !salonGame) {
          const p = prev ?? { bestStars: 0, bestAccuracy: 0, plays: 0 }
          lessons[outcome.lessonId] = {
            bestStars: outcome.failed ? p.bestStars : Math.max(p.bestStars, outcome.stars),
            bestAccuracy: outcome.failed ? p.bestAccuracy : Math.max(p.bestAccuracy, outcome.accuracy),
            plays: p.plays + 1,
          }
        }
        const lessonsCompleted = s.lessonsCompleted + (outcome.failed ? 0 : 1)

        // Quests are picked for what was open before this lesson.
        const eligible = questEligible(openStars((id) => s.lessons[id]?.bestStars ?? 0, s.placed))
        const q = advanceQuests(dailyFor(s.quests, today, eligible), weeklyFor(s.weekly, weekKey(now), eligible), {
          outcome,
          kind: outcome.kind ?? 'drill',
          xp: lessonXp,
          isNew: !prev && !UNSCORED.includes(outcome.lessonId) && !salonGame,
          beatBest: !!prev && prev.plays > 0 && outcome.accuracy > prev.bestAccuracy,
          starsGained: Math.max(0, (lessons[outcome.lessonId]?.bestStars ?? 0) - (prev?.bestStars ?? 0)),
          firstOfDay: s.streak.lastDay !== today,
        })
        const xpLines = [...lessonLines, ...q.xpLines]
        const xpGained = sumXp(xpLines)
        const totalXp = s.totalXp + xpGained
        const dailyXp = dailyBefore + xpGained

        const newBadges = newlyEarnedBadges(
          {
            totalXp,
            streak: streak.count,
            lessonsCompleted,
            outcome,
            threeStarLessons: Object.entries(lessons)
              .filter(([, l]) => l.bestStars >= 3)
              .map(([id]) => id),
            allTrebleLessonIds: TREBLE_LESSONS.map((l) => l.id),
            allBassLessonIds: BASS_LESSONS.map((l) => l.id),
            allScaleLessonIds: SCALE_LESSONS.map((l) => l.id),
            // The bridge lessons from the Atölye are optional: the badge does not wait for them.
            allChordLessonIds: CHORD_LESSONS.filter((l) => !l.bridge).map((l) => l.id),
            bossesDefeated: BOSS_LESSON_IDS.filter((id) => (lessons[id]?.bestStars ?? 0) >= 1).length,
            bossCount: BOSS_LESSON_IDS.length,
            weeklyDone: q.weeklyDone,
            keyUnitsDone: KEY_UNITS.filter((u) => unitDone(u.id, (id) => lessons[id]?.bestStars ?? 0)).map((u) => u.id),
            sightDays: sightNext.days,
            etudeLevelsDone: ETUDE_LEVELS.filter((l) =>
              l.lessons.every((x) => (lessons[x.id]?.bestStars ?? 0) >= 1),
            ).map((l) => l.level),
            readingLevelsDone: readingLevelsDone((id) => lessons[id]?.bestStars ?? 0),
            readingStarred: READING_LESSONS.filter((x) => (lessons[x.id]?.bestStars ?? 0) >= 1).map((x) => x.id),
          },
          Object.keys(s.badges),
        )
        const badges = { ...s.badges }
        for (const b of newBadges) badges[b.id] = now.getTime()

        const costumes = newCostumes(
          { level: levelFromXp(s.totalXp).level, badges: Object.keys(s.badges) },
          { level: levelFromXp(totalXp).level, badges: Object.keys(badges) },
        )

        const paceBefore = s.pace[outcome.lessonId] ?? 1
        // Endless Salon games always end with the hearts gone: their pace stays as it is.
        const paceAfter =
          PACE_KINDS.includes(outcome.kind ?? 'drill') && !salonGame ? nextPace(paceBefore, outcome) : paceBefore
        const pace = paceAfter === paceBefore ? s.pace : { ...s.pace, [outcome.lessonId]: paceAfter }

        const salonBefore = s.salon[outcome.lessonId]
        const salonNext = salonGame && outcome.salon ? nextRecord(salonBefore, outcome.salon) : null

        const ghostBefore = s.ghosts[outcome.lessonId]
        const ghostKept = !!outcome.ghost && beatsGhost(ghostBefore, outcome.ghost)

        if (save)
          set({
            pace,
            ...(ghostKept && { ghosts: { ...s.ghosts, [outcome.lessonId]: outcome.ghost! } }),
            ...(salonNext && { salon: { ...s.salon, [outcome.lessonId]: salonNext.record } }),
            ...(mixBonus && { mixDay: today }),
            ...(sightNext !== sightBefore && { sight: sightNext }),
            totalXp,
            streak,
            daily: { day: today, xp: dailyXp },
            lessons,
            lessonsCompleted,
            badges,
            quests: q.daily,
            weekly: q.weekly,
          })

        return {
          xpLines,
          xpGained,
          levelBefore: levelFromXp(s.totalXp).level,
          levelAfter: levelFromXp(totalXp).level,
          streak: streak.count,
          streakExtended: s.streak.lastDay !== today,
          dailyXp,
          dailyGoal: s.dailyGoal,
          goalJustReached: dailyBefore < s.dailyGoal && dailyXp >= s.dailyGoal,
          newBadges,
          previousBestAccuracy: prev && prev.plays > 0 ? prev.bestAccuracy : null,
          lessonXp,
          quests: { steps: q.steps, chestOpened: q.chestOpened, weeklyDone: q.weeklyDone },
          ...(paceAfter !== paceBefore && { pace: { from: paceBefore, to: paceAfter } }),
          ...(outcome.sight?.daily && {
            sight: {
              from: sightBefore.level,
              to: sightNext.level,
              good: sightNext.good,
              counted: sightNext !== sightBefore,
            },
          }),
          ...(costumes.length && { costumes }),
          ...(ghostBefore && outcome.ghost && { ghost: { before: ghostBefore.score, beaten: ghostKept } }),
          ...(salonNext &&
            outcome.salon && {
              record: {
                ...outcome.salon,
                before: salonBefore?.best ?? 0,
                isNew: salonNext.isNew,
              },
            }),
        }
      },

      setDailyGoal: (xp) => set({ dailyGoal: xp }),
    }),
    {
      name: 'profile',
      storage: createJSONStorage(() => idbStorage),
      onRehydrateStorage: () => () => {
        hydrated = true
      },
      partialize: ({
        completeLesson: _c,
        setDailyGoal: _s,
        ensureQuests: _e,
        closeWeekSummary: _w,
        setCostume: _k,
        socialReward: _r,
        giveBadge: _g,
        place: _p,
        ...data
      }) => data,
    },
  ),
)
