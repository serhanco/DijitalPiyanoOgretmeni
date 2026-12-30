import { useEffect, useLayoutEffect, useState } from 'react'
import { Greeting } from '../components/Greeting'
import { DailyMixCard } from '../components/DailyMixCard'
import { FoldCapsule } from '../components/FoldCapsule'
import { SalonCard } from '../components/SalonCard'
import { HomeShortcuts } from '../components/HomeShortcuts'
import { MidiPanel } from '../components/MidiPanel'
import { QuestBoard } from '../components/QuestBoard'
import { EtudeCard } from '../components/EtudeCard'
import { WorkshopCard } from '../components/WorkshopCard'
import { SightCard } from '../components/SightCard'
import { FriendsCard } from '../components/FriendsCard'
import { clearToast, useAccount } from '../cloud/account'
import { LessonPeek } from '../components/LessonPeek'
import { LastWeekCard } from '../components/WeekSummary'
import { foldPath } from '../progress/mapFold'
import { keySign, propSide, sceneOf, unitToCelebrate } from '../progress/scenery'
import { KeyBalloon, SceneProp } from '../components/scenery/Scenery'
import { MapNotis } from '../components/MapNotis'
import { burstConfetti } from '../components/confetti'
import { KEYS } from '../games/keys/units'
import { MIX_LESSON_ID } from '../progress/mix'
import { TopBar } from '../components/TopBar'
import { UnitNav, type UnitRow } from '../components/UnitNav'
import type { NoteLesson } from '../games/noteHunter/lessons'
import { type Clef, CLEF_NAMES } from '../music/notes'
import {
  buildReviewLesson,
  isUnlocked,
  mapNodeOf,
  openStars,
  UNITS,
  unitDone,
  weakestNotes,
} from '../progress/curriculum'
import { noteScores } from '../progress/history'
import { useProfile } from '../state/profile'
import { useSettings } from '../state/settings'
import { useMidi } from '../midi/midiStore'
import { Icon } from '../components/icons/Icon'

interface Props {
  onStart: (lesson: NoteLesson) => void
  onProfile: () => void
  onCalibrate: () => void
  onSetup: () => void
  onSalon: () => void
  onEtudes: () => void
  onWorkshop: () => void
  onSight: () => void
  onFriends: () => void
  /** Starts the placement test (the Başlangıç banner's "Biraz biliyorum"). */
  onPlacement: () => void
  /** The node of the lesson the learner comes back from (`mapNodeOf` in curriculum): the map scrolls to it. */
  focus?: string
}

/** Where the map was scrolled when it was left, for coming back from the profile or the calibration. */
let savedScroll: number | null = null

/**
 * Back from a lesson, the map glides to the lesson's node and centres it: a jump to just above
 * it, then a smooth scroll over the last stretch so the eye follows. Without motion it jumps.
 * Without a lesson (profile, calibration) the map is where it was left.
 */
function useMapScroll(focus: string | undefined) {
  useLayoutEffect(() => {
    const node = focus ? document.querySelector<HTMLElement>(`[data-node="${CSS.escape(focus)}"]`) : null
    if (!node) {
      if (savedScroll !== null) window.scrollTo(0, savedScroll)
    } else {
      const r = node.getBoundingClientRect()
      const target = Math.max(0, window.scrollY + r.top + r.height / 2 - window.innerHeight / 2)
      if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) window.scrollTo(0, target)
      else {
        window.scrollTo(0, Math.max(0, target - window.innerHeight * 0.4))
        window.scrollTo({ top: target, behavior: 'smooth' })
      }
    }
    // The next screen (a lesson, the profile) opens at its top.
    return () => {
      savedScroll = window.scrollY
      window.scrollTo(0, 0)
    }
  }, [focus])
}

/** A wide window (desktop) puts the quests and the keyboard in a side panel instead of two short cards. */
const WIDE = '(min-width: 1100px)'
function useWide(): boolean {
  const [wide, setWide] = useState(() => window.matchMedia?.(WIDE).matches ?? false)
  useEffect(() => {
    const mq = window.matchMedia?.(WIDE)
    if (!mq) return
    const on = () => setWide(mq.matches)
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])
  return wide
}

const CELEBRATED_KEY = 'dpo-celebrated'

/** Units whose end was celebrated (`unitToCelebrate`), kept in localStorage. */
function celebratedUnits(): string[] | null {
  try {
    const raw = localStorage.getItem(CELEBRATED_KEY)
    return raw ? (JSON.parse(raw) as string[]) : null
  } catch {
    return null
  }
}

/** Finished units that the learner opened again, kept while the app runs. */
const openedUnits = new Set<string>()
/** Folds of finished lessons in a row (`progress/mapFold.ts`) that the learner opened, kept while the app runs. */
const openedFolds = new Set<string>()

/** Horizontal offsets that make the lesson path zigzag, Duolingo style. */
const ZIGZAG = [0, 56, 84, 56, 0, -56, -84, -56]
const REVIEW_NOTE_COUNT = 4

export function HomeScreen({
  onStart,
  onProfile,
  onCalibrate,
  onSetup,
  onSalon,
  onEtudes,
  onWorkshop,
  onSight,
  onFriends,
  onPlacement,
  focus,
}: Props) {
  const lessons = useProfile((s) => s.lessons)
  const placedAt = useProfile((s) => s.placed)
  const testMode = useSettings((s) => s.testMode)
  const midiConnected = useMidi((s) => s.devices.length > 0)
  const bestStars = (id: string) => lessons[id]?.bestStars ?? 0
  // Lessons the placement test opened count as passed for the unlock rules, without stars.
  const placed = (id: string) => !!placedAt[id]
  const opens = openStars(bestStars, placedAt)
  const unlockedLesson = (id: string) => testMode || isUnlocked(id, opens)
  const [weak, setWeak] = useState<Record<Clef, number[]>>({ treble: [], bass: [] })
  const [toast, setToast] = useState<string | null>(null)
  const [peek, setPeek] = useState<NoteLesson | null>(null)
  const [navOpen, setNavOpen] = useState(false)
  const wide = useWide()
  const [, rerender] = useState(0)
  useMapScroll(focus)

  useEffect(() => {
    let alive = true
    const weakOf = (scores: Awaited<ReturnType<typeof noteScores>>) =>
      scores.length >= REVIEW_NOTE_COUNT ? weakestNotes(scores, REVIEW_NOTE_COUNT) : []
    Promise.all([noteScores('treble'), noteScores('bass')])
      .then(([treble, bass]) => alive && setWeak({ treble: weakOf(treble), bass: weakOf(bass) }))
      .catch(() => undefined)
    return () => {
      alive = false
    }
  }, [])

  useEffect(() => {
    if (!toast) return
    const t = window.setTimeout(() => setToast(null), 2200)
    return () => clearTimeout(t)
  }, [toast])
  // A friends reward or a new friend says so once.
  const accountToast = useAccount((s) => s.toast)
  useEffect(() => {
    if (!accountToast) return
    const t = window.setTimeout(clearToast, 3500)
    return () => clearTimeout(t)
  }, [accountToast])

  // The first unlocked lesson without stars is where the learner is.
  // Bosses are a side challenge: they wave their own bubble.
  // Without a MIDI keyboard the lessons that need a real piano are stepped over, and a bridge lesson the
  // learner has already gone past (the lesson after it has a star) does not call them back.
  const passed = (l: NoteLesson) => {
    const unit = UNITS.find((u) => u.lessons.includes(l))!
    return unit.lessons.slice(unit.lessons.indexOf(l) + 1).some((x) => bestStars(x.id) > 0)
  }
  const current = UNITS.flatMap((u) => u.lessons).find(
    (l) =>
      l.kind !== 'boss' &&
      unlockedLesson(l.id) &&
      bestStars(l.id) === 0 &&
      !placed(l.id) &&
      !(l.piano && !midiConnected) &&
      !(l.bridge && passed(l)),
  )

  // A finished unit (boss included) folds into its banner; test mode and a lesson just left keep it open.
  // Bridge lessons are optional: a unit is done without them.
  const allDone = (unit: (typeof UNITS)[number]) =>
    !unit.comingSoon && unit.lessons.every((l) => l.bridge || bestStars(l.id) > 0)
  const finished = (unit: (typeof UNITS)[number]) =>
    !testMode && allDone(unit) && !unit.lessons.some((l) => mapNodeOf(l) === focus || l.id === focus)
  // Back from the lesson that finished a unit: confetti, a golden path and Notiş dancing, once per unit.
  const [celebrate] = useState(() => {
    if (testMode) return undefined
    const focusUnit = UNITS.find((u) => u.lessons.some((l) => l.id === focus || mapNodeOf(l) === focus))?.id
    const done = UNITS.filter(allDone).map((u) => u.id)
    const { celebrate, seen } = unitToCelebrate(focusUnit, done, celebratedUnits())
    try {
      localStorage.setItem(CELEBRATED_KEY, JSON.stringify(seen))
    } catch {
      // Without storage the celebration may come again; nothing else depends on it.
    }
    return celebrate
  })
  const [cheering, setCheering] = useState(!!celebrate)
  useEffect(() => {
    if (!celebrate) return
    const confetti = window.setTimeout(burstConfetti, 700)
    const quiet = window.setTimeout(() => setCheering(false), 3200)
    return () => {
      clearTimeout(confetti)
      clearTimeout(quiet)
    }
  }, [celebrate])
  const shownToast =
    toast ?? accountToast ?? (cheering ? `🎉 ${UNITS.find((u) => u.id === celebrate)?.title} bitti!` : null)

  const stars = (unit: (typeof UNITS)[number]) => unit.lessons.reduce((n, l) => n + bestStars(l.id), 0)
  const folded = (unit: (typeof UNITS)[number]) => finished(unit) && !openedUnits.has(unit.id)
  const toggle = (opened: Set<string>, id: string) => {
    if (opened.has(id)) opened.delete(id)
    else opened.add(id)
    rerender((n) => n + 1)
  }
  const toggleUnit = (id: string) => toggle(openedUnits, id)
  // Inside an unfinished unit, finished lessons in a row fold; the current lesson and the one just left stay out.
  const keepInSight = (l: NoteLesson) => l.id === current?.id || l.id === focus || mapNodeOf(l) === focus
  const pathOf = (unit: (typeof UNITS)[number], path: NoteLesson[]) =>
    testMode || finished(unit)
      ? path.map((lesson) => ({ kind: 'node' as const, lesson }))
      : foldPath(path, (l) => (bestStars(l.id) > 0 || placed(l.id)) && unlockedLesson(l.id), keepInSight, openedFolds)
  const unitRows: UnitRow[] = UNITS.map((u) => ({
    id: u.id,
    title: u.title,
    color: u.color,
    done: u.lessons.filter((l) => bestStars(l.id) > 0).length,
    total: u.lessons.length,
    locked: !!u.requires && !unlockedLesson(u.lessons[0].id),
    soon: !!u.comingSoon,
  }))
  const jumpTo = (id: string) => {
    openedUnits.add(id)
    setNavOpen(false)
    rerender((n) => n + 1)
    requestAnimationFrame(() => {
      const el = document.querySelector<HTMLElement>(`[data-unit="${CSS.escape(id)}"]`)
      if (!el) return
      const top = el.getBoundingClientRect().top + window.scrollY - 76
      const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
      window.scrollTo({ top, behavior: reduced ? 'auto' : 'smooth' })
    })
  }

  return (
    <div className={`home ${wide ? 'wide' : ''}`}>
      <TopBar
        onProfile={onProfile}
        onCalibrate={onCalibrate}
        onSetup={onSetup}
        onUnits={() => setNavOpen(true)}
        onHint={setToast}
      />
      {wide && (
        <aside className="home-side" aria-label="Günlük özet">
          <QuestBoard />
          <MidiPanel onSetup={onSetup} />
        </aside>
      )}
      {testMode && (
        <p className="test-banner">
          🧪 <b>Test modu açık:</b> bütün dersler açık. Bir şey görünce sağdaki 📝 ile not bırak.
        </p>
      )}
      <Greeting />
      <LastWeekCard />
      <FriendsCard onOpen={onFriends} />
      <DailyMixCard onStart={onStart} back={focus === MIX_LESSON_ID} />
      <SalonCard onOpen={onSalon} />
      <EtudeCard onOpen={onEtudes} />
      <WorkshopCard onOpen={onWorkshop} />
      <SightCard onStart={onStart} onOpen={onSight} />
      {!wide && <HomeShortcuts onSetup={onSetup} />}

      {UNITS.map((unit) => {
        // A unit waiting for another one (Başlangıç) says so on its banner.
        const waiting = !!unit.requires && !unlockedLesson(unit.lessons[0].id)
        const requiredTitle = UNITS.find((u) => u.id === unit.requires)?.title
        // The weak-notes review comes before the boss, the unit's last node.
        const path = unit.lessons.filter((l) => l.kind !== 'boss')
        const boss = unit.lessons.find((l) => l.kind === 'boss')
        const items = pathOf(unit, path)
        const keyIndex = KEYS.findIndex((k) => `key-${k.id}` === unit.id)
        const scene = sceneOf(unit.id, keyIndex < 0 ? undefined : keyIndex)
        // Beside each node: Notiş at the lesson to play next, else a thing of the unit's scenery.
        const beside = (i: number, offset: number, isCurrent: boolean) =>
          isCurrent ? (
            <MapNotis side={propSide(offset, i)} offset={offset} hop={!!focus} cheer={cheering} />
          ) : (
            <SceneProp name={scene.props[i % scene.props.length]} side={propSide(offset, i)} offset={offset} />
          )
        const node = (lesson: NoteLesson, i: number) => {
          const unlocked = unlockedLesson(lesson.id)
          const stars = bestStars(lesson.id)
          const isCurrent = current?.id === lesson.id
          const isBoss = lesson.kind === 'boss'
          const offset = isBoss ? 0 : ZIGZAG[i % ZIGZAG.length]
          return (
            <div
              key={lesson.id}
              className={`path-step ${focus === lesson.id ? 'back' : ''} ${isBoss ? 'boss-step-node' : ''}`}
              data-node={lesson.id}
              data-placed={(placed(lesson.id) && stars === 0) || undefined}
              data-piano={lesson.piano}
              style={{ transform: `translateX(${offset}px)` }}
            >
              {!isBoss && beside(i, offset, isCurrent)}
              {(isCurrent || (isBoss && isUnlocked(lesson.id, opens) && stars === 0)) && (
                <span className={`start-bubble ${isBoss ? 'boss' : ''}`}>{isBoss ? 'BOSS!' : 'BAŞLA'}</span>
              )}
              <span className="node-wrap">
                <button
                  className={`node ${isBoss ? 'boss' : ''} ${unlocked ? 'open' : 'locked'} ${stars === 3 ? 'gold' : ''} ${isCurrent ? 'current' : ''}`}
                  style={unlocked ? ({ '--node': unit.color } as React.CSSProperties) : undefined}
                  onClick={() =>
                    unlocked
                      ? setPeek(lesson)
                      : setToast(
                          i === 0 && waiting
                            ? `Bu ünite ${requiredTitle} ünitesinin bütün dersleri bitince açılır.`
                            : isBoss
                              ? 'Boss, ünitenin son dersi bir yıldızla bitince açılır.'
                              : 'Bu dersi açmak için önceki dersi en az 1 yıldızla bitir.',
                        )
                  }
                  aria-label={`${lesson.title}${unlocked ? '' : ' (kilitli)'}`}
                >
                  <Icon name={unlocked ? (lesson.kind ?? 'drill') : 'lock'} />
                </button>
                {unlocked && stars > 0 && (
                  <span className={`medal m${stars}`} aria-hidden>
                    {stars === 3 ? (isBoss ? '🏆' : '👑') : stars === 2 ? '★★' : '★'}
                  </span>
                )}
                {lesson.piano && (
                  <span
                    className="node-piano"
                    title={lesson.piano === 'pedal' ? 'Piyanoyla: pedal gerekir' : 'Piyanoyla: basma gücü ölçülür'}
                    aria-hidden
                  >
                    🎹
                  </span>
                )}
                {unlocked && stars === 0 && placed(lesson.id) && (
                  <span className="medal placed" title="Yerleştirme sınavıyla açıldı" aria-hidden>
                    ⤳
                  </span>
                )}
              </span>
              <span className="node-title">{lesson.title}</span>
              <span className="node-stars" aria-label={`${stars} yıldız`}>
                {[1, 2, 3].map((s) => (
                  <span key={s} className={s <= stars ? 'on' : ''}>
                    ★
                  </span>
                ))}
              </span>
            </div>
          )
        }
        return (
          <section
            key={unit.id}
            className={`unit ${unit.comingSoon ? 'soon' : ''}`}
            data-unit={unit.id}
            data-waiting={waiting || undefined}
            data-folded={folded(unit) || undefined}
            data-scene={scene.id}
            data-celebrate={celebrate === unit.id || undefined}
            style={{ '--sky': scene.sky, '--ground': scene.ground } as React.CSSProperties}
          >
            <header className="unit-banner" style={{ background: unit.comingSoon ? undefined : unit.color }}>
              {keyIndex >= 0 && <KeyBalloon sign={keySign(KEYS[keyIndex].major)} />}
              <h2>{unit.title}</h2>
              <p>{unit.comingSoon ? 'Yakında' : unit.subtitle}</p>
              {!unit.comingSoon && !waiting && (
                <p className="unit-progress" aria-label={`${stars(unit)} / ${unit.lessons.length * 3} yıldız`}>
                  <span className="unit-progress-bar" aria-hidden>
                    <span style={{ width: `${(stars(unit) / (unit.lessons.length * 3)) * 100}%` }} />
                  </span>
                  <span>
                    {finished(unit) ? '🏅 ' : ''}★ {stars(unit)}/{unit.lessons.length * 3}
                  </span>
                </p>
              )}
              {waiting && <p className="unit-lock">🔒 {requiredTitle} bitince açılır</p>}
              {unit.id === 'basics' && !testMode && !unitDone('basics', opens) && (
                <button className="unit-placement" onClick={onPlacement} data-placement-start>
                  ⤳ Biraz biliyorum: yerleştirme sınavı
                </button>
              )}
              {finished(unit) && (
                <button
                  className="unit-fold"
                  onClick={() => toggleUnit(unit.id)}
                  aria-expanded={!folded(unit)}
                  data-unit-fold={unit.id}
                >
                  {folded(unit) ? '✓ Bitti · aç' : 'Katla'}
                </button>
              )}
            </header>

            {(unit.id === 'rhythm' || unit.id === 'rhythm2') && !folded(unit) && (
              <button className="calib-tip" onClick={onCalibrate}>
                ⏱ Bluetooth piyanoyla mı çalışıyorsun? Önce <b>gecikme ayarını</b> yap.
              </button>
            )}

            {!unit.comingSoon && !folded(unit) && (
              <div className="path">
                {items.map((item, i) =>
                  item.kind === 'node' ? (
                    node(item.lesson, i)
                  ) : (
                    <div key={item.id} className={`path-step path-fold ${item.kind === 'fold' ? '' : 'open'}`}>
                      <FoldCapsule
                        id={item.id}
                        lessons={item.lessons}
                        folded={item.kind === 'fold'}
                        stars={bestStars}
                        placed={placed}
                        color={unit.color}
                        onToggle={() => toggle(openedFolds, item.id)}
                      />
                    </div>
                  ),
                )}

                {unit.review &&
                  (() => {
                    const clef = unit.lessons[0].clef
                    const notes = weak[clef]
                    return (
                      <div
                        className={`path-step ${focus === `review-${clef}` ? 'back' : ''}`}
                        data-node={`review-${clef}`}
                        style={{ transform: `translateX(${ZIGZAG[items.length % ZIGZAG.length]}px)` }}
                      >
                        <button
                          className={`node review ${notes.length ? 'open' : 'locked'}`}
                          onClick={() =>
                            notes.length
                              ? onStart(buildReviewLesson(clef, notes))
                              : setToast('Birkaç ders bitirince zayıf notalarını burada çalışabilirsin.')
                          }
                          aria-label={`Zayıf notalar tekrarı (${CLEF_NAMES[clef]})`}
                        >
                          <Icon name="review" />
                        </button>
                        <span className="node-title">Zayıf Notalar</span>
                      </div>
                    )
                  })()}
                {boss && node(boss, path.length)}
              </div>
            )}
          </section>
        )
      })}

      {peek && (
        <LessonPeek
          lesson={peek}
          stars={bestStars(peek.id)}
          bestAccuracy={lessons[peek.id] ? lessons[peek.id].bestAccuracy : null}
          plays={lessons[peek.id]?.plays ?? 0}
          onStart={() => {
            setPeek(null)
            onStart(peek)
          }}
          onClose={() => setPeek(null)}
        />
      )}
      {navOpen && <UnitNav rows={unitRows} onPick={jumpTo} onClose={() => setNavOpen(false)} />}

      {shownToast && (
        <div className="toast" role="status">
          {shownToast}
        </div>
      )}
    </div>
  )
}
