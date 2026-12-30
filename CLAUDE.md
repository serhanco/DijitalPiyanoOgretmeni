# CLAUDE.md

Guidance for Claude Code (and any developer) working in this repository.

## What this is

**Dijital Piyano Öğretmeni**: a Duolingo-style piano teaching app. The learner connects a digital piano over Bluetooth
or USB MIDI and progresses through gamified lessons: treble clef → bass clef → both hands; note reading, rhythm and
timing, scales, chords, inversions, arpeggios. Many varied arcade mini-games (Flappy Bird-, Tapper-, Chrome Dino-style
and more) sit on top of a shared "skill provider" so every game works with every skill.

Owner: Serhan (GitHub `serhanco`). First goal: a prototype for the owner's own learning.

Read these before starting work:

- `docs/PLAN.md`: the phased roadmap (phases 0–13), the game × skill matrix and the status table.
- `docs/GECMIS.md`: the owner's requests in their own words, decisions made and their reasons, and what has been done.

## Working with the owner

- **Speak Turkish** with the owner. In-app text is Turkish (solfège names: Do Re Mi Fa Sol La Si). Code, identifiers and
  comments are English.
- The owner asked for **autopilot**: work phase by phase without waiting for approval of each step. One PR per phase.
  If the previous phase's PR is not merged yet, branch the next phase from it (stacked PRs) and say so in the PR.
- Every activity must end with a report telling the learner **which topic** they did well or poorly in and **by how
  much**.
- The owner loves cute characters and animation (Duolingo-like) and wants gamification to be **creative and varied**.
- Keep `docs/PLAN.md` (status table) and `docs/GECMIS.md` (done table) up to date when a phase lands.

## Commands

```bash
npm install
npm run dev           # Vite dev server (Web MIDI works on localhost)
npm test              # Vitest unit tests
npm run lint          # oxlint
npm run format:check  # Prettier (npm run format to fix)
npm run typecheck     # tsc -b
npm run build         # tsc -b && vite build → dist/
npm run smoke         # Playwright smoke test against a running preview (see below)
npm run layout        # Layout suite: every game type on desktop, phone upright and sideways (see below)
npm run piano         # Fake Clavinova: setup wizard, pedal, piano output, offline start, Dokunuş, Ejderha, Deşifre
npm run cloud         # Phase 17 checks with the fake cloud: two devices, invite link, league, duel, delete account
npx cap sync android  # After npm run build: copy dist/ into the Android app (built by CI, android.yml)
LILYPOND=/path/to/lilypond node scripts/etudes/import.mjs <id> <mutopia dir>[!file][#from-to]   # Import an étude (FAZLAR.md)
```

CI (`.github/workflows/ci.yml`) runs lint, format check, tests and build on every PR; the layout suite in three parts
on three machines (`LAYOUT_SHARD=1/3` …, reports in the job summaries, screenshots as the `layout-screens-<part>`
artifacts); and `npm run piano` with `npm run cloud` in the `devices` job (screenshots as the `device-screens`
artifact). The builds read the repository variables `SUPABASE_URL` and `SUPABASE_ANON_KEY` (`docs/HESAP.md`);
`supabase-keepalive.yml` pings the project weekly. `deploy.yml` publishes `dist/` to
GitHub Pages on every push to `main` (requires Settings → Pages → Source: "GitHub Actions"). Vite `base` is `./` so the
build works under the repo sub-path.

## Architecture

```
src/
  music/notes.ts          MIDI number helpers: solfège names, VexFlow keys, staff placement (line/space/outside)
  midi/midiMessage.ts     Raw MIDI bytes → note on/off (velocity 0 = off)
  midi/midiStore.ts       Zustand store around navigator.requestMIDIAccess; hot-plug via onstatechange
  input/inputBus.ts       Single pub/sub stream of NoteEvents from every source: 'midi' | 'screen' | 'computer'
  input/computerKeyboard  Physical-key (KeyboardEvent.code) piano mapping, Z/X octave shift
  audio/piano.ts          Lazy Tone.js Sampler with Salamander samples (cached by the service worker)
  audio/useSoundRouting   Plays sound per settings (MIDI input silent by default: the piano makes its own sound)
  components/             Staff (VexFlow, scaled via viewBox), PianoKeyboard (multi-touch, slide), MidiPanel
  games/noteHunter/       lessons.ts (+ bassLessons, handsLessons), session.ts (pure engine), summary.ts (pure report)
  games/melody/           (phase 6) MelodySession: melodies with one or two keys per step
  music/scales.ts         (phase 7) scale spelling, key signatures, fingerings, thumb crossings
  games/scales/           (phase 7) scale steps, Gam Merdiveni plan, scale reports, unit 5 lessons
  games/memory/           (phase 7) Melodi Hafızası engine (Simon with scale fragments)
  music/chords.ts         (phase 8) chord spelling, inversions, fingers, identifyChord, progressions, arpeggio runs
  games/etudes/           (phase 15a) scores imported from Mutopia (data/), score reader, catalog, Etüt Kitaplığı levels
  games/touch/            (phase 18) dynamics bands, TouchSession (touch, articulation, pedal), Uyuyan Ejderha, unit 6
  games/sight/            (phase 18) Günün Deşifresi: rule-written pieces per level, daily lesson and level progress
  games/reading/          Akor Okuma Atölyesi: read chords from notes, voicings, questions rebuilt each play, levels, report;
                          (part B) patterns.ts accompaniments by rule, harmony.ts keys/numerals/progressions, figures.ts,
                          tips.ts reading and playing tips, post.ts + postDecks.ts Akor Postası (PostScreen);
                          (part C) colour.ts colour-chord look-alikes, colourLessons.ts, masterLessons.ts
  games/theory/           Başlangıç unit: QuizSession (cards + quiz), theory content, gradual note lessons
  games/chords/           (phase 8) ChordListener + ChordSession, chord report, arpeggio steps / Arpej Sörfü plan, unit 6
  screens/                Home, NoteHunter, Results (simple state machine in App.tsx, no router)
  state/settings.ts       Zustand + localStorage settings
  testing/                Test mode (notes with context, TestTools) and the progress code (backup, backupStore)
  progress/               (phase 2) gamification rules, Dexie DB, history, curriculum
  state/profile.ts        (phase 2) XP/streak/badges store persisted to IndexedDB via a Dexie kv table
  cloud/                  (phase 17) accounts and friends: backend (Supabase or fake), merge, social, account store
  notify/reminder.ts      (phase 17) Android streak reminders (local notifications)
supabase/schema.sql       (phase 17) tables and row level security, run once in the Supabase SQL editor
```

Principles:

- **Game logic is pure and unit tested** (no React, no timers, time passed in). UI subscribes to `inputBus` and feeds
  presses to the engine. Follow this for every new game.
- **All input goes through `inputBus`.** Never read MIDI directly in a game; that keeps the on-screen keyboard, computer
  keyboard and MIDI interchangeable (and makes Playwright testing possible by clicking `.key[data-midi]`).
- **Performance:** the game screen (VexFlow + Bravura font, ~700 kB) is lazy-loaded; Tone.js is dynamically imported.
  Keep the first screen light. Planned arcade games use PixiJS in their own lazy chunk.
- **On-screen keyboard size:** never hand-pick a lesson's `keyboard`. Note lessons go through `withKeyboards`
  (`games/noteHunter/keyboard.ts`), pattern lessons through `stepsKeyboard`; both use `fitKeyboard` (`music/notes.ts`):
  notes inside one Do–Do octave get exactly that octave, wider sets run lowest to highest note, at least 8 white keys.
  Note-reading lessons pass `{ fromDo: true }` so the keyboard always starts on Do. `PianoKeyboard` keeps white keys
  at least `MIN_WHITE_KEY_PX` (28 px) wide and scrolls sideways when it does not fit, keeping its `focus` keys (the
  next notes) in view; a one-octave keyboard (`[data-octave]`) is taller outside the arcade games.
- **Back to the map:** `App` passes `focus = mapNodeOf(lesson)` when a lesson ends or is left; `HomeScreen` jumps to
  just above that `[data-node]`, glides it to the centre and ripples a ring (`.path-step.back`); reduced motion jumps.
  Other screens come back to the scroll position the map was left at, and every screen opened from the map starts at
  its top. The map's `TopBar` is sticky and its ⚙️ button (`aria-label="Ayarlar"`) opens `components/SettingsPanel.tsx`
  as a sheet (`.settings-sheet`, closed by "Ayarları kapat", Escape or a tap outside).
- Reaction time counts only prompts answered right on the first try. Accuracy = first-try correct / prompts seen.

## Current state and next steps

| Branch                           | State                                                                               |
| -------------------------------- | ----------------------------------------------------------------------------------- |
| `main`                           | Phases 0–18, R0, Başlangıç, test mode, the rhythm curriculum, the game rounds, live |
| `claude/project-thread-dvl03v`   | Akor Okuma Atölyesi part A: levels 1–4, three bridge lessons in the chords unit     |
| `claude/project-thread-dvl03v-b` | Part B (stacked on A): levels 5–8, tips, Akor Postası, Hızlı Okuma, Salon, badges   |
| `claude/project-thread-dvl03v-c` | Part C (stacked on B): level 9 colour chords, level 10 master works, triplets       |

When a PR is merged, retarget the next one in the stack to `main`. Check live PR state with `gh pr list` before branching.

Each phase's details (modules, engines, settings keys, data attributes, test hooks) are in **`docs/FAZLAR.md`**.
Read the section for the area you are changing before you start.

**December 2026 review** (`/mnt/project-files/degerlendirme/rapor.md`): before new features the roadmap became
R0 small fixes and setup (signing key, Supabase) → R1 a week on the owner's real Clavinova → R2 experience redesign
with separate screen and piano paths (`settings.playMode`, set in the welcome, is its ground) → R3 art direction,
sound and game feel → R4 content balance and a melody library (incl. anonymous Turkish folk tunes and aksak
rhythms) → R5 store release and iOS (the old phase 19). Plans: `R2-deneyim-plani.md`, `R3-sanat-plani.md`,
`R4-icerik-plani.md` in the same folder. Each step's plan is reviewed with the owner before it starts; the owner
asked to **pause after each phase**: check the plan against the code, test, report with suggestions, and wait for
the go.

**Akor Okuma Atölyesi** (owner's request, 2026-12-30; plan `/mnt/project-files/akor-okuma/plan.md`, approved): an
area that teaches only reading chords, broken chords and inversions, in parts A (levels 1–4), B (levels 5–8,
accompaniment patterns, practical tips, Akor Postası and Hızlı Okuma, BWV 999) and C (level 9 Renkli Akorlar: sus2,
sus4, aug, 6, add9, 9, power chords; level 10 master works, tuplets, Moonlight from Mutopia's CC BY-SA typesetting,
the only non-PD data file), stacked PRs. Details in `docs/FAZLAR.md`.

## Testing in a real browser

`scripts/smoke.mjs` plays real lessons in Chromium: the treble unit (drills, Nota Kuşu, Balon Patlatma, a lesson that
runs out of hearts), then all fifty-five lessons of the two rhythm units (theory, Yankı, patterns, games, songs incl. 3/4 and dotted ones) (the page presses keys on each beat with `setTimeout`, one run 60 ms late; one checks the remembered tempo), the bass unit (drills, bird, left-hand melody, balloon), the hands unit (grand staff, middle C on both staves, Nota Barmeni, melodies with two keys pressed 30 ms apart),
all twenty-four scale lessons (scale drills with one and two hands and two octaves, four Gam Merdiveni runs at a faster
tempo, two tempo ladders: one passed in three rounds whose raised tempo is checked on reopening, one with a late second
round that stops the ladder; three Melodi Hafızası games, one with a wrong key, one by ear), all twenty-four chord lessons
(chords pressed 25 ms apart and once 140 ms apart, a wrong inversion in Aşçı: Çevrimler, progressions with both hands,
arpeggios, three Arpej Sörfü runs incl. a tempo ladder), a latency calibration that must measure 30 ms, the profile with its rhythm chart, a fake Akai MIDI input (recognised, octave hint), and that progress survives a reload. The staff exposes the current note as
`.staff-wrap[data-note]`, and keys are `.key[data-midi]`.

```bash
npm run build && (npx vite preview --port 4173 &) && sleep 3
CHROMIUM_PATH=/opt/pw-browsers/chromium npm run smoke -- /tmp/screens
```

`scripts/layout.mjs` (**layout suite**, in CI) opens one lesson of every game type (theory, drills incl. intro, wide
keyboard and grand staff, Nota Kuşu, Balon, Nota Barmeni, Nota Treni, Kayıp Kuş Sesi, melody, rhythm, Dino, Davulcu, scales incl. two octaves with
two hands, Gam Merdiveni, both memory games, chords, Kulaktan Akor, Aşçı, Uzay, Akor Barmeni, arpeggio, Sörf, Nota Şelalesi in both modes) in test
mode on a desktop window (1366×700), a phone upright (390×844) and sideways (844×390, touch), plus the screens with a
staff once in dark mode (`koyu`: the inverted notation must sit on a dark box), plays a little, ends it
with "Dersi bitir" and checks the play screen, the start card and the results: nothing sticks out sideways, play area
and keyboard on screen together without scrolling and not overlapping, white keys ≥ 28 px, the wanted keys in the
visible part of the keyboard, Pixi canvases fill their stage, Başla buttons on screen; Uzay Savunması measures how long
a new invader's card is cut off at the top. Back on the map after every lesson it checks the lesson's node is
centred (`mapPlace`), and `mapReturns` checks leaving a lesson halfway, reduced motion and coming back from the profile; `topBar` checks the
sticky bar and the settings sheet.
It writes `rapor.md` / `rapor.json` and screenshots. Warnings (⚠️) and
`KNOWN` problems (🟠, already reported) do not fail the run; remove a `KNOWN` entry when its fix lands. `LAYOUT_ONLY=space,bird`
and `LAYOUT_VIEWPORTS=yatay` narrow a run; `LAYOUT_SHARD=2/3` runs one part and `LAYOUT_LIST=1` prints its cases.

`SMOKE_ONLY=chords` plays Başlangıç (it unlocks the others) and then unit 6 (a few minutes instead of the whole curriculum); `SMOKE_ONLY=songs` plays Başlangıç and unit 9 (a section repeat, both hands, the Kanon tempo ladder, Konser); `SMOKE_ONLY=games` plays Nota Treni and the Oyun Salonu; `SMOKE_ONLY=test` checks test mode and the progress code; `SMOKE_ONLY=keys` plays the G major unit and the key circle; `SMOKE_ONLY=etudes` plays the Etüt Kitaplığı; `SMOKE_ONLY=reading` plays the Akor Okuma Atölyesi (locks, a report with a wrong answer, picture answers, level 3 for Akor Gözü, Bach's bars, a pattern lesson, the tips, an Akor Postası round, Hızlı Okuma's minute and the endless post game for their badges, all of level 9, both Bach lessons and the Moonlight with its credit card, a bridge lesson). Look at the screenshots after UI
changes. Piano samples fail to load in a sandbox without network; the script ignores
that error.

## Known gaps

- Rhythm timing is only tested with simulated presses; real MIDI and touch latency still need the owner's calibration.
- Not yet tested with a real MIDI keyboard (the setup wizard's report is meant for that). The Android app has only been
  compiled by CI, not run on a device.
- In the browser, Bluetooth MIDI on Android needs pairing through a helper app (pairing in the OS Bluetooth settings
  only connects audio; the Android app finds the piano itself); on macOS via Audio MIDI Setup; on Windows USB is most
  reliable. iOS has no Web MIDI.
- The owner's keyboards (verified from spec sheets on 2026-10-07): at home a **Yamaha Clavinova CLP-845** (88 keys, USB
  TO HOST and Bluetooth audio + MIDI; Yamaha notes some regions ship without Bluetooth); at the office an **Akai MPK Mini
  MK3** (25 keys, USB only, class compliant, no sound of its own). Port names in `keyboards.ts` are educated guesses
  until the owner connects them.
- Font bundle includes all Nunito subsets; could be trimmed to latin + latin-ext.
- Accounts and friends have only run against the fake cloud until the Supabase project is set up (`docs/HESAP.md`).
