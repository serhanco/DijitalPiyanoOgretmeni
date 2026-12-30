// Plays one lesson on the screen of its kind. The screens are lazy: each
// brings its own renderer (VexFlow, PixiJS, Tone.js) when it is first needed.

import { lazy, Suspense, useState } from 'react'
import { GameIntro } from '../components/GameIntro'
import { introFor, markIntroSeen } from '../games/intro'
import type { NoteLesson } from '../games/noteHunter/lessons'
import type { SessionSummary } from '../games/noteHunter/summary'
import { useWakeLock } from './useWakeLock'

// The staff renderer (VexFlow + music font) is large: App loads it after the home screen.
const loadGame = () => import('./NoteHunterScreen')
const NoteHunterScreen = lazy(() => loadGame().then((m) => ({ default: m.NoteHunterScreen })))
// Arcade games bring PixiJS: their own chunk, loaded on demand.
// Melodies read from the staff (VexFlow, like the drill).
const MelodyScreen = lazy(() => import('./MelodyScreen').then((m) => ({ default: m.MelodyScreen })))
const ChordScreen = lazy(() => import('./ChordScreen').then((m) => ({ default: m.ChordScreen })))
const TheoryScreen = lazy(() => import('./TheoryScreen').then((m) => ({ default: m.TheoryScreen })))
const EarScreen = lazy(() => import('./EarScreen').then((m) => ({ default: m.EarScreen })))
const SongScreen = lazy(() => import('./SongScreen').then((m) => ({ default: m.SongScreen })))
const DuetScreen = lazy(() => import('./DuetScreen').then((m) => ({ default: m.DuetScreen })))
const MemoryScreen = lazy(() => import('./MemoryScreen').then((m) => ({ default: m.MemoryScreen })))
const ArcadeScreen = lazy(() => import('./ArcadeScreen').then((m) => ({ default: m.ArcadeScreen })))
const ChordArcadeScreen = lazy(() => import('./ChordArcadeScreen').then((m) => ({ default: m.ChordArcadeScreen })))
// Rhythm activities: the notation drill (VexFlow) and the beat arcade games (PixiJS).
const RhythmScreen = lazy(() => import('./RhythmScreen').then((m) => ({ default: m.RhythmScreen })))
const BeatArcadeScreen = lazy(() => import('./BeatArcadeScreen').then((m) => ({ default: m.BeatArcadeScreen })))
const BossScreen = lazy(() => import('./BossScreen').then((m) => ({ default: m.BossScreen })))
const MixScreen = lazy(() => import('./MixScreen').then((m) => ({ default: m.MixScreen })))
const TouchScreen = lazy(() => import('./TouchScreen').then((m) => ({ default: m.TouchScreen })))
const DragonScreen = lazy(() => import('./DragonScreen').then((m) => ({ default: m.DragonScreen })))
const PlacementScreen = lazy(() => import('./PlacementScreen').then((m) => ({ default: m.PlacementScreen })))
const PostScreen = lazy(() => import('./PostScreen').then((m) => ({ default: m.PostScreen })))

export interface LessonScreenProps {
  lesson: NoteLesson
  onFinish: (summary: SessionSummary) => void
  onExit: () => void
}

export function LessonPlayer(props: LessonScreenProps) {
  // Oyun arası Notiş: the first time a game opens, its rule comes first (the game waits behind it).
  const [intro, setIntro] = useState(() => introFor(props.lesson.kind))
  useWakeLock()
  return (
    <>
      <LessonScreen {...props} />
      {intro && (
        <GameIntro
          intro={intro}
          onDone={() => {
            markIntroSeen(props.lesson.kind!)
            setIntro(null)
          }}
        />
      )}
    </>
  )
}

function LessonScreen({ lesson, onFinish, onExit }: LessonScreenProps) {
  return (
    <Suspense fallback={<p className="muted">Yükleniyor…</p>}>
      {lesson.kind === 'boss' ? (
        <BossScreen lesson={lesson} onFinish={onFinish} onExit={onExit} />
      ) : lesson.kind === 'mix' ? (
        <MixScreen lesson={lesson} onFinish={onFinish} onExit={onExit} />
      ) : lesson.kind === 'placement' ? (
        <PlacementScreen lesson={lesson} onFinish={onFinish} onExit={onExit} />
      ) : lesson.kind === 'touch' ? (
        <TouchScreen lesson={lesson} onFinish={onFinish} onExit={onExit} />
      ) : lesson.kind === 'dragon' ? (
        <DragonScreen lesson={lesson} onFinish={onFinish} onExit={onExit} />
      ) : lesson.kind === 'post' || lesson.kind === 'sprint' ? (
        <PostScreen lesson={lesson} onFinish={onFinish} onExit={onExit} />
      ) : lesson.kind === 'theory' || lesson.kind === 'reading' ? (
        <TheoryScreen lesson={lesson} onFinish={onFinish} onExit={onExit} />
      ) : lesson.kind === 'bird' ||
        lesson.kind === 'balloon' ||
        lesson.kind === 'bar' ||
        lesson.kind === 'train' ||
        lesson.kind === 'chirp' ||
        lesson.kind === 'frog' ? (
        <ArcadeScreen lesson={lesson} onFinish={onFinish} onExit={onExit} />
      ) : lesson.kind === 'melody' || lesson.kind === 'scale' || lesson.kind === 'arpeggio' ? (
        <MelodyScreen lesson={lesson} onFinish={onFinish} onExit={onExit} />
      ) : lesson.kind === 'chord' ? (
        <ChordScreen lesson={lesson} onFinish={onFinish} onExit={onExit} />
      ) : lesson.kind === 'chef' || lesson.kind === 'space' || lesson.kind === 'chordbar' ? (
        <ChordArcadeScreen lesson={lesson} onFinish={onFinish} onExit={onExit} />
      ) : lesson.kind === 'rhythm' ? (
        <RhythmScreen lesson={lesson} onFinish={onFinish} onExit={onExit} />
      ) : lesson.kind === 'ear' ? (
        <EarScreen lesson={lesson} onFinish={onFinish} onExit={onExit} />
      ) : lesson.kind === 'waterfall' || lesson.kind === 'etude' ? (
        <SongScreen lesson={lesson} onFinish={onFinish} onExit={onExit} />
      ) : lesson.kind === 'duet' ? (
        <DuetScreen lesson={lesson} onFinish={onFinish} onExit={onExit} />
      ) : lesson.kind === 'memory' ? (
        <MemoryScreen lesson={lesson} onFinish={onFinish} onExit={onExit} />
      ) : lesson.kind === 'dino' || lesson.kind === 'drum' || lesson.kind === 'ladder' || lesson.kind === 'surf' ? (
        <BeatArcadeScreen lesson={lesson} onFinish={onFinish} onExit={onExit} />
      ) : (
        <NoteHunterScreen lesson={lesson} onFinish={onFinish} onExit={onExit} />
      )}
    </Suspense>
  )
}
