import { bandOf, usesTwoLevels } from '../games/touch/dynamics'
import type { TouchSummary } from '../games/touch/report'
import { SIGHT_GOOD_DAYS } from '../games/sight/lessons'
import { type ChordSummary, LATE_VOICE_TEXT } from '../games/chords/report'
import type { BossLook } from '../games/boss/bosses'
import type { BossSummary } from '../games/boss/report'
import type { SongSummary } from '../games/songs/report'
import type { EarSummary } from '../games/ear/session'
import type { MemorySummary } from '../games/memory/engine'
import type { DuetSummary } from '../games/duet/session'
import { type NoteLesson, PATTERN_KINDS } from '../games/noteHunter/lessons'
import { isReadingId } from '../games/reading/lessons'
import { SPEED_STEP_MS } from '../games/reading/meta'
import type { ReadingSummary } from '../games/reading/report'
import type { ScaleSummary } from '../games/scales/steps'
import type { HandStat, SessionSummary, SyncSummary, TimingSummary } from '../games/noteHunter/summary'
import { describeOffset, JUDGEMENT_LABELS, JUDGEMENTS } from '../rhythm/timing'
import { ROUND_PASS, type TempoLadderSummary } from '../rhythm/tempoLadder'
import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { playParts } from '../audio/earSound'
import { initPiano } from '../audio/piano'
import { sfx } from '../audio/sfx'
import { BossMonster } from '../components/BossMonster'
import { CountUp } from '../components/Celebration'
import { burstConfetti } from '../components/confetti'
import { Mascot, type MascotMood } from '../components/Mascot'
import { GoalRing } from '../components/TopBar'
import { type Clef, CLEF_NAMES, solfegeName } from '../music/notes'
import { type Reward, useProfile } from '../state/profile'
import type { Costume } from '../progress/wardrobe'
import { paceText } from '../progress/adaptive'
import { type CardMove, inDays, MAX_BOX } from '../progress/srs'
import { duelFor } from '../cloud/rival'
import { type PlacementSummary, verdictText } from '../progress/placement'
import { findLesson } from '../progress/curriculum'
import { sendBeat } from '../cloud/account'

interface Props {
  lesson: NoteLesson
  summary: SessionSummary
  reward: Reward
  /** Ended early with test mode's "Dersi bitir": nothing was saved. */
  trial?: boolean
  onRetry: () => void
  onHome: () => void
  /** Start a short drill on these notes, on their staff (or both staves). */
  onPractice: (notes: number[], clef: Clef | 'grand') => void
  /** Where the spaced-repetition cards went; null while they are worked out. */
  moves?: CardMove[] | null
  /** Rhythm lessons: the suggested tempo moved by this play. */
  tempo?: { from: number; to: number }
  /** Opens the Akor Okuma Atölyesi (offered after a bridge reading lesson). */
  onWorkshop?: () => void
}

const pct = (x: number) => `%${Math.round(x * 100)}`
/** Seconds with a decimal comma, as Turkish writes them: "0,8 sn". */
const secs = (ms: number | null) => (ms === null ? '–' : `${(ms / 1000).toFixed(1).replace('.', ',')} sn`)

function Bar({ value }: { value: number }) {
  const tone = value >= 0.9 ? 'good' : value >= 0.7 ? 'mid' : 'low'
  return (
    <div className="bar">
      <div className={`bar-fill ${tone}`} style={{ width: `${Math.max(value, 0.02) * 100}%` }} />
    </div>
  )
}

/** Timing distribution and how early or late the player tends to be. */
function TimingCard({ timing }: { timing: TimingSummary }) {
  const max = Math.max(1, ...JUDGEMENTS.map((j) => timing.counts[j]))
  const mean = timing.meanOffsetMs
  // The strip spans ±200 ms around the beat.
  const pos = (ms: number) => `${50 + Math.max(-50, Math.min(50, ms / 4))}%`
  return (
    <section className="card timing-card">
      <h2>Zamanlama</h2>
      <div className="timing-bars">
        {JUDGEMENTS.map((j) => (
          <div key={j} className="timing-row">
            <span>{JUDGEMENT_LABELS[j]}</span>
            <div className="bar">
              <div className={`bar-fill judge-${j}`} style={{ width: `${(timing.counts[j] / max) * 100}%` }} />
            </div>
            <span className="topic-pct">{timing.counts[j]}</span>
          </div>
        ))}
      </div>
      {mean !== null && (
        <>
          <p className="timing-mean">
            Ortalama sapma: <b>{describeOffset(mean)}</b>
            {timing.meanAbsOffsetMs !== null && (
              <> · vuruştan ortalama uzaklık {Math.round(timing.meanAbsOffsetMs)} ms</>
            )}
          </p>
          <div className="offset-strip" aria-hidden>
            <span className="offset-zone" />
            <span className="offset-zero" />
            {timing.offsets.map((o, i) => (
              <span key={i} className="offset-dot" style={{ left: pos(o) }} />
            ))}
            <span className="offset-mean" style={{ left: pos(mean) }} />
          </div>
          <p className="small muted offset-axis">
            <span>erken</span>
            <span>vuruş</span>
            <span>geç</span>
          </p>
        </>
      )}
      <p className="small muted">
        Tempo {timing.bpm} BPM
        {timing.rests > 0 && (
          <>
            {' '}
            · {timing.rests} esin {timing.restsKept} tanesinde sustun
          </>
        )}
        {timing.hold && (
          <>
            {' '}
            · {timing.hold.judged} notanın {timing.hold.ok} tanesini süresi kadar tuttun
            {timing.hold.short > 0 && <>, {timing.hold.short} tanesini erken bıraktın</>}
            {timing.hold.long > 0 && <>, {timing.hold.long} tanesini esin içine taşırdın</>}
          </>
        )}
        {timing.stray > 0 && <> · {timing.stray} fazladan basış</>}
        {timing.bestCombo >= 3 && <> · en uzun seri {timing.bestCombo}</>}
      </p>
    </section>
  )
}

/** Accuracy and speed of each hand, and how well they played together. */
function HandsCard({ hands, sync }: { hands?: HandStat[]; sync?: SyncSummary }) {
  const shown = hands?.filter((h) => h.shown > 0) ?? []
  return (
    <section className="card hands-card">
      <h2>Ellere göre</h2>
      {shown.map((h) => (
        <div key={h.hand} className="topic-row">
          <span>
            {h.hand === 'right' ? '🫱' : '🫲'} {h.label}
          </span>
          <Bar value={h.accuracy} />
          <span className="topic-pct">{pct(h.accuracy)}</span>
          <span className="small muted hand-speed">{secs(h.avgReactionMs)}</span>
        </div>
      ))}
      {shown.length === 2 && <p className="small muted">{handAdvice(shown[0], shown[1])}</p>}
      {sync && (
        <div className="sync">
          <h3>İki el uyumu</h3>
          <p>
            İki tuşa birlikte basılan {sync.pairs} yerin <b>{sync.together}</b> tanesinde eller aynı anda indi (
            {pct(sync.together / sync.pairs)}).
          </p>
          {sync.meanGapMs !== null && sync.meanLeadMs !== null && (
            <p className="small muted">
              Eller arasında ortalama {Math.round(sync.meanGapMs)} ms fark var
              {Math.abs(sync.meanLeadMs) >= 30
                ? `; genelde ${sync.meanLeadMs < 0 ? 'sol' : 'sağ'} el önce basıyor.`
                : '; iki el de dengeli.'}
            </p>
          )}
        </div>
      )}
    </section>
  )
}

/** Evenness of the scale (or arpeggio) and how the thumb crossings went. */
function ScaleCard({ scale, arpeggio }: { scale: ScaleSummary; arpeggio: boolean }) {
  const { evenness, meanIntervalMs, crossings } = scale
  const crossAcc = crossings.shown ? crossings.firstTry / crossings.shown : null
  const what = arpeggio ? 'Arpejin' : 'Gamın'
  const advice =
    crossAcc !== null && crossAcc < 0.8
      ? 'Parmak geçişlerinde zorlanıyorsun: geçişten önceki notada başparmağını hazırla ve yavaş çal.'
      : evenness !== null && evenness < 0.7
        ? `Notalar arasındaki süre değişiyor. İçinden sayarak her notaya eşit süre ver, sonra ${arpeggio ? 'Arpej Sörfü' : 'Gam Merdiveni'}’nde metronomla dene.`
        : `${what} düzgün akıyor. Bir sonraki adım: aynı eşitlikle biraz daha hızlı.`
  return (
    <section className="card scale-card">
      <h2>{arpeggio ? 'Arpej tekniği' : 'Gam tekniği'}</h2>
      <p className="small muted">
        {crossings.shown > 0 && (
          <>
            {crossings.shown} geçişin {crossings.firstTry} tanesinde doğru notaya ilk denemede bastın.{' '}
          </>
        )}
        {meanIntervalMs !== null && (
          <>
            Notalar arası ortalama {(meanIntervalMs / 1000).toFixed(2).replace('.', ',')} sn (yaklaşık{' '}
            {Math.round(60000 / meanIntervalMs)} BPM).
          </>
        )}
      </p>
      <p className="small">{advice}</p>
    </section>
  )
}

/** How together the chords' notes came down, which note lags, and the chords to practise. */
function ChordCard({ chords }: { chords: ChordSummary }) {
  const share = chords.played ? chords.together / chords.played : null
  const advice =
    chords.inversionMistakes > 0
      ? 'Çevrimlerde en alttaki notaya dikkat: kök durumda kök, 1. çevrimde üçlü, 2. çevrimde beşli en altta.'
      : share !== null && share < 0.7
        ? `Notalar doğru ama birlikte inmiyor${chords.lateVoice ? `; genelde ${LATE_VOICE_TEXT[chords.lateVoice]} geç geliyor` : ''}. Parmakları önce tuşların üstüne koy, sonra tek hareketle bas.`
        : chords.lateVoice
          ? `Dağınık basılan akorlarda genelde ${LATE_VOICE_TEXT[chords.lateVoice]} geç geliyor.`
          : 'Akorların derli toplu iniyor. Sırada daha hızlı geçişler var.'
  return (
    <section className="card chord-card">
      <h2>Akor tekniği</h2>
      {share !== null && (
        <p>
          Çaldığın {chords.played} akorun <b>{chords.together}</b> tanesinde bütün notalar aynı anda indi ({pct(share)}
          ).
          {chords.meanSpreadMs !== null && (
            <span className="small muted"> İlk ve son nota arası ortalama {Math.round(chords.meanSpreadMs)} ms.</span>
          )}
        </p>
      )}
      {(chords.inversionMistakes > 0 || chords.incomplete > 0) && (
        <p className="small muted">
          {chords.inversionMistakes > 0 && <>{chords.inversionMistakes} kez yanlış çevrim. </>}
          {chords.incomplete > 0 && <>{chords.incomplete} kez akor yarım bırakıldı.</>}
        </p>
      )}
      <p className="small">{advice}</p>
      {chords.weakest.length > 0 && (
        <>
          <h3>Biraz daha çalışalım</h3>
          <ul className="weak-list">
            {chords.weakest.map((c) => (
              <li key={c.name}>
                <b>{c.name}</b>: {c.shown} kez çıktı, {c.firstTry} kez ilk denemede doğru
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  )
}

/** The rounds of a tempo ladder: which tempos were passed, and the new starting tempo. */
function TempoLadderCard({ ladder }: { ladder: TempoLadderSummary }) {
  const failedAt = ladder.rounds.find((r) => !r.passed)
  return (
    <section className="card tempo-card">
      <h2>Tempo merdiveni</h2>
      <ol className="tempo-steps">
        {ladder.tempos.map((bpm, i) => {
          const r = ladder.rounds[i]
          const state = !r ? 'todo' : r.passed ? 'passed' : 'failed'
          return (
            <li key={bpm} className={`tempo-step ${state}`}>
              <b>{bpm}</b> BPM
              <span className="small">{r ? `${r.passed ? '✓' : '✗'} %${Math.round(r.score * 100)}` : 'oynanmadı'}</span>
            </li>
          )
        })}
      </ol>
      <p className="small">
        {ladder.raisedTo !== null
          ? `Bütün turları geçtin! Tempo kalıcı olarak yükseldi: bir dahaki sefere ${ladder.raisedTo} BPM’den başlıyorsun.`
          : failedAt
            ? `${failedAt.bpm} BPM’de zamanlaman %${Math.round(failedAt.score * 100)} kaldı; turu geçmek için %${Math.round(ROUND_PASS * 100)} gerekiyor. Tempo şimdilik aynı kalıyor.`
            : 'Tempo en üst basamakta.'}
      </p>
    </section>
  )
}

/** Kulak Dedektifi: cases solved, replays, and the answers most often confused, with advice. */
/** Akor okuma: the reading time against the last lessons, what tempted the wrong answers, the answers confused. */
function ReadingCard({ reading, onWorkshop }: { reading: ReadingSummary; onWorkshop?: () => void }) {
  const { avgMs, previousMs } = reading
  const change = avgMs !== null && previousMs !== null ? previousMs - avgMs : null
  return (
    <section className="card reading-card">
      <h2>👓 Okuma</h2>
      {avgMs !== null && (
        <p data-reading-ms={Math.round(avgMs)}>
          Bir akoru ortalama <b>{secs(avgMs)}</b> içinde okudun
          {reading.fastestMs !== null && <> (en hızlısı {secs(reading.fastestMs)})</>}.
          {change !== null &&
            (change > SPEED_STEP_MS ? (
              <> Önceki derslerden {secs(change)} daha hızlı. 🚀</>
            ) : change < -SPEED_STEP_MS ? (
              <> Önceki derslerde {secs(previousMs)} idi: bugün acele etmedin, bu da iyi.</>
            ) : (
              <> Önceki derslerle aynı hızda.</>
            ))}
        </p>
      )}
      {reading.traps.length > 0 && (
        <>
          <p className="small muted">Seni en çok yanıltanlar:</p>
          <ul>
            {reading.traps.map((t) => (
              <li key={t.trap}>
                <b>{t.label}</b>: {t.count} kez. {t.tip}
              </li>
            ))}
          </ul>
        </>
      )}
      {reading.confusions.length > 0 && (
        <>
          <p className="small muted">Karıştırdıkların:</p>
          <ul>
            {reading.confusions.map((c) => (
              <li key={`${c.right}|${c.said}`}>
                “{c.right}” yerine “{c.said}” dedin{c.count > 1 ? `: ${c.count} kez` : ''}.
              </li>
            ))}
          </ul>
        </>
      )}
      {!reading.traps.length && !reading.confusions.length && <p>Hiçbir akoru karıştırmadın. 👓</p>}
      {reading.tip && (
        <p className="reading-tip" data-tip={reading.tip.id}>
          💡{' '}
          <b>
            {reading.tip.kind === 'play' ? 'Çalarken' : 'Okurken'}: {reading.tip.title}.
          </b>{' '}
          {reading.tip.text}
        </p>
      )}
      {onWorkshop && (
        <>
          <p className="small muted">
            Akor Okuma Atölyesi’nde daha fazlası var: çevrimler, arpejler, Bach ve Beethoven’dan ölçüler.
          </p>
          <button className="btn btn-small workshop-btn" onClick={onWorkshop}>
            Atölye’ye git
          </button>
        </>
      )}
    </section>
  )
}

function EarCard({ ear }: { ear: EarSummary }) {
  return (
    <section className="card ear-card">
      <h2>Kulak</h2>
      <p>
        Çözülen vaka: <b>{ear.solved}</b> / {ear.cases} · Tekrar dinleme: <b>{ear.replays}</b>
      </p>
      {ear.confusions.length > 0 ? (
        <>
          <p className="small muted">En çok karıştırdıkların:</p>
          <ul>
            {ear.confusions.map((c, i) => (
              <li key={`${c.answer}|${c.chosen}`}>
                <b>{c.answer}</b> sesini {c.count} kez <b>{c.chosen}</b> sandın. {ear.tips[i]}
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p>Hiçbir sesi karıştırmadın. 🎧</p>
      )}
    </section>
  )
}

const MARK_LABEL: Record<string, string> = { p: 'p', mp: 'mp', mf: 'mf', f: 'f' }

/** Dokunuş: every stroke's strength as a bar against its mark's band, and the tips that came up most. */
function TouchCard({ touch }: { touch: TouchSummary }) {
  const levels = touch.levels.slice(-24)
  const marks = touch.marks.slice(-24)
  const two = usesTwoLevels(marks.map((m) => m ?? undefined))
  return (
    <section className="card touch-card" data-measured={touch.measured || undefined}>
      <h2>Dokunuş</h2>
      {touch.measured && marks.some(Boolean) ? (
        <div className="touch-bars" aria-label="Her notanın gücü">
          {levels.map((level, i) => {
            const mark = marks[i]
            const band = mark ? bandOf(mark, two) : null
            const inside = level !== null && band ? level >= band[0] && level <= band[1] : null
            return (
              <div className="touch-bar" key={i} data-mark={mark ?? undefined}>
                {band && (
                  <span
                    className="touch-bar-band"
                    style={{ bottom: `${band[0] * 100}%`, height: `${(band[1] - band[0]) * 100}%` }}
                  />
                )}
                {level !== null && (
                  <span
                    className={`touch-bar-fill ${inside === false ? 'off' : ''}`}
                    style={{ height: `${Math.max(4, level * 100)}%` }}
                  />
                )}
                <span className="touch-bar-mark">{mark ? MARK_LABEL[mark] : ''}</span>
              </div>
            )
          })}
        </div>
      ) : touch.measured ? null : (
        <p className="small muted">
          Basma gücü ve pedal ölçülmedi (ekran ya da bilgisayar klavyesiyle çalındı). Bağlı ve kesik çalma ölçüldü.
        </p>
      )}
      {touch.tips.length > 0 ? (
        <ul className="touch-tips">
          {touch.tips.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      ) : (
        <p>Her nota istendiği gibi çalındı. 🎹</p>
      )}
    </section>
  )
}

/** Günün Deşifresi: how much was kept going, the longest clean run and the level. */
function SightResultCard({ sight, reward }: { sight: NonNullable<SessionSummary['sight']>; reward?: Reward['sight'] }) {
  return (
    <section className="card sight-result" data-flow={Math.round(sight.flow * 100)}>
      <h2>Deşifre</h2>
      <p>
        Akış: <b>%{Math.round(sight.flow * 100)}</b> ({sight.kept}/{sight.total} notada durmadan devam) · En uzun temiz
        seri: <b>{sight.longestRun}</b> nota
      </p>
      {reward && (
        <p data-sight-level={reward.to}>
          {!reward.counted
            ? `Bugünün deşifresi zaten sayıldı; seviye ${reward.to}.`
            : reward.to > reward.from
              ? `🎉 Seviye ${reward.to}'e çıktın!`
              : reward.to < reward.from
                ? `Yarın seviye ${reward.to} ile devam ediyoruz; acele yok.`
                : `Seviye ${reward.to}: üst seviyeye ${SIGHT_GOOD_DAYS - reward.good} iyi gün kaldı.`}
        </p>
      )}
    </section>
  )
}

/** Nota Şelalesi: each section's success, the repeats it needed, and what to practise next. */
function SongCard({ song }: { song: SongSummary }) {
  const best = Math.max(...song.sections.map((x) => x.accuracy))
  const worst = Math.min(...song.sections.map((x) => x.accuracy))
  return (
    <section className="card song-card">
      <h2>Şarkı</h2>
      <p>
        🎵 <b>{song.title}</b> · {song.mode === 'wait' ? 'bekleyen mod' : 'ritimli mod'}
        {song.repeats > 0 && ` · ${song.repeats} bölüm tekrarı`}
      </p>
      {song.sections.length > 1 && (
        <ul className="song-sections">
          {song.sections.map((x) => (
            <li
              key={x.label}
              data-best={(x.accuracy === best && best > worst) || undefined}
              data-worst={(x.accuracy === worst && best > worst && worst < 0.8) || undefined}
            >
              <span>{x.label}</span>
              <b>%{Math.round(x.accuracy * 100)}</b>
              {x.repeats > 0 && (
                <span className="small muted">{x.fixed ? ' 🔁 tekrarda düzeldi' : ' 🔁 tekrarlandı'}</span>
              )}
            </li>
          ))}
        </ul>
      )}
      <p className="small">💡 {song.tip}</p>
    </section>
  )
}

/** The boss fight: the hit of every phase and whether the boss fell. */
function BossCard({ boss, look }: { boss: BossSummary; look?: BossLook }) {
  return (
    <section className="card boss-card" data-defeated={boss.defeated || undefined}>
      <h2>Boss</h2>
      {look && (
        <div className="boss-card-monster">
          <BossMonster look={look} name={boss.name} mood={boss.defeated ? 'defeated' : 'laugh'} size={84} />
        </div>
      )}
      <p>
        👾 <b>{boss.name}</b> {boss.defeated ? 'yenildi! 🏆' : `kazandı: ${Math.round(boss.hp)} canı kaldı.`}
      </p>
      <ul className="boss-phases">
        {boss.phases.map((p, i) => (
          <li key={p.label} data-failed={p.failed || undefined}>
            <span>
              {i + 1}. {p.label} <span className="small muted">({p.title})</span>
            </span>
            <b>%{Math.round(p.accuracy * 100)}</b>
            <span className="small">{p.failed ? '💔 canlar bitti' : `⚔️ ${Math.round(p.damage)} hasar`}</span>
          </li>
        ))}
        {boss.skipped.map((label, i) => (
          <li key={label} className="muted">
            <span>
              {boss.phases.length + i + 1}. {label}
            </span>
            <span className="small">oynanmadı</span>
          </li>
        ))}
      </ul>
      <p className="small">💡 {boss.tip}</p>
    </section>
  )
}

/** Yerleştirme sınavı: each section's verdict, how many lessons it opened and where to start. */
function PlacementCard({ placement }: { placement: PlacementSummary }) {
  const asked = placement.sections.filter((s) => s.verdict !== 'locked')
  return (
    <section className="card placement-card" data-opened={placement.opened.length}>
      <h2>Yerleştirme</h2>
      <p>
        ⤳ <b>{placement.opened.length} ders açıldı.</b> Yıldızları yok: haritada istediğini oynayıp yıldız
        toplayabilirsin.
      </p>
      <ul className="placement-sections">
        {asked.map((s) => (
          <li key={s.id} data-section={s.id} data-verdict={s.verdict}>
            <span className="placement-verdict">{verdictText(s.verdict)}</span>
            <span>
              <b>{s.title}</b>
              {s.passed.length > 0 && <span className="small"> · {s.passed.join(', ')} ✓</span>}
              {s.stoppedAt && <span className="small muted"> · {s.stoppedAt} çalışılacak</span>}
              {s.verdict !== 'known' && s.startAt && (
                <span className="small muted"> · başla: {findLesson(s.startAt)?.title}</span>
              )}
            </span>
            <span className="small">{s.opened ? `${s.opened} ders` : ''}</span>
          </li>
        ))}
      </ul>
      {placement.sections.some((s) => s.verdict === 'locked') && (
        <p className="small muted">
          Sorulmayanlar (
          {placement.sections
            .filter((s) => s.verdict === 'locked')
            .map((s) => s.title)
            .join(', ')}
          ): önce gereken konular. Profil → "Seviyemi belirle" ile sonra yeniden girebilirsin.
        </p>
      )}
    </section>
  )
}

/** Quests this lesson moved on, the chest and the weekly challenge. */
function QuestCard({ quests }: { quests: Reward['quests'] }) {
  if (!quests.steps.length) return null
  return (
    <section className="card quest-card">
      <h2>Görevler</h2>
      <ul className="quest-steps">
        {quests.steps.map((s) => (
          <li key={s.def.id} data-done={s.completed || undefined}>
            <span aria-hidden>{s.completed ? '✅' : s.def.icon}</span> {s.def.title}{' '}
            <b>
              {s.after}/{s.def.target}
            </b>
          </li>
        ))}
      </ul>
      {quests.chestOpened && <p className="quest-chest-open">🎁 Bugünün üç görevi tamam: sandık açıldı!</p>}
      {quests.weeklyDone && <p className="quest-chest-open">🏵️ Haftalık meydan okuma tamam!</p>}
    </section>
  )
}

/** Five little boxes, the card's one filled. */
function BoxMeter({ box }: { box: number }) {
  return (
    <span className="box-meter" aria-label={`Kutu ${box}`}>
      {Array.from({ length: MAX_BOX }, (_, i) => (
        <span key={i} className={i < box ? 'on' : ''} />
      ))}
    </span>
  )
}

const KIND_ICONS: Record<CardMove['kind'], string> = {
  note: '♪',
  chord: '🎼',
  scale: '🎹',
  arpeggio: '〰️',
  read: '👓',
}

const moveText = (m: CardMove) =>
  m.from === null
    ? `yeni kart, kutu ${m.to}`
    : m.to > m.from
      ? `kutu ${m.from} → ${m.to}`
      : m.to < m.from
        ? `kutu ${m.from} → ${m.to}, başa döndü`
        : `kutu ${m.to}'de kaldı`

/**
 * Spaced repetition: where each card went and when it comes back. The mix
 * lists every card; other lessons say it in one line.
 */
function ReviewCard({ moves, full }: { moves: CardMove[]; full: boolean }) {
  if (!moves.length) return null
  const up = moves.filter((m) => m.from !== null && m.to > m.from).length
  const down = moves.filter((m) => m.from !== null && m.to < m.from).length
  const fresh = moves.filter((m) => m.from === null).length
  const parts = [
    up && `${up} kart bir üst kutuya çıktı`,
    down && `${down} kart başa döndü`,
    fresh && `${fresh} yeni kart`,
  ].filter(Boolean)
  if (!full)
    return (
      <p className="review-line">
        🗂️ Tekrar kartları: {parts.length ? parts.join(', ') : `${moves.length} kart yerinde kaldı`}. Zamanı gelince
        Günün Karışımı'nda yine çıkacaklar.
      </p>
    )
  // Cards that went back first, then the ones that moved up, then the rest.
  const order = (m: CardMove) => (m.from !== null && m.to < m.from ? 0 : m.from !== null && m.to > m.from ? 1 : 2)
  const sorted = [...moves].sort((a, b) => order(a) - order(b) || a.label.localeCompare(b.label, 'tr'))
  return (
    <section className="card review-card">
      <h2>Aralıklı tekrar</h2>
      {parts.length > 0 && <p>{parts.join(', ')}.</p>}
      <ul className="review-moves">
        {sorted.map((m) => (
          <li key={m.key} data-move={order(m) === 0 ? 'down' : order(m) === 1 ? 'up' : 'stay'}>
            <b>
              <span aria-hidden>{KIND_ICONS[m.kind]}</span> {m.label}
            </b>
            <BoxMeter box={m.to} />
            <span className="small muted">
              {moveText(m)}, {inDays(m.days)}
            </span>
          </li>
        ))}
      </ul>
      <p className="small muted">İyi bildiğin kartlar daha seyrek, zorlandıkların daha sık gelir.</p>
    </section>
  )
}

/** Adaptive difficulty: the game's pace or the suggested tempo for next time. */
function AdaptLine({ pace, tempo }: { pace?: Reward['pace']; tempo?: { from: number; to: number } }) {
  if (!pace && !tempo) return null
  return (
    <section className="card adapt-card">
      {pace && (
        <p data-adapt="pace">
          {pace.to > pace.from
            ? `🚀 Çok iyiydi! Bu oyun bir dahaki sefere biraz daha hızlı: ${paceText(pace.to)}.`
            : `🐢 Bir dahaki sefere biraz daha yavaş (${paceText(pace.to)}): önce rahatça oturt.`}
        </p>
      )}
      {tempo && (
        <p data-adapt="tempo">
          {tempo.to > tempo.from
            ? `🎵 Üç yıldız! Önerilen tempo ${tempo.from} → ${tempo.to} BPM.`
            : `🎵 Önerilen tempo ${tempo.from} → ${tempo.to} BPM; oturunca yine hızlanır.`}
        </p>
      )}
    </section>
  )
}

function salonMessage(record: Reward['record'], summary: SessionSummary): string {
  if (!record) return summary.message
  if (record.isNew)
    return record.before > 0 ? `Yeni rekor! ${record.before} puanı geçtin.` : 'İlk rekorun! Şimdi onu geçmeye çalış.'
  return `Rekorun ${record.before}. ${record.before - record.score <= 3 ? 'Az kaldı!' : 'Bir dahakine!'}`
}

/** Oyun Salonu: the score against the record. */
function RecordCard({
  record,
  endless,
  summary,
}: {
  record?: Reward['record']
  endless: boolean
  summary: SessionSummary
}) {
  const unit = summary.post?.mode === 'sprint' ? ' akor' : endless ? ' puan' : '%'
  return (
    <section className="card record-card" data-new={record?.isNew || undefined}>
      <h2>{record?.isNew ? '🏆 Yeni rekor!' : '🏆 Rekor'}</h2>
      <p>
        Bu oyun:{' '}
        <b>
          {record?.score ?? (endless ? (summary.arcade?.score ?? 0) : Math.round(summary.accuracy * 100))}
          {unit}
        </b>
        {record && record.before > 0 && (
          <>
            {' '}
            · önceki rekor{' '}
            <b>
              {record.before}
              {unit}
            </b>
          </>
        )}
      </p>
      {endless && summary.arcade && (
        <p className="small muted">
          En uzun seri {summary.arcade.bestCombo}
          {summary.arcade.surprises > 0 ? ` · ${summary.arcade.surprises} sürpriz` : ''} · ilk denemede doğru{' '}
          {summary.firstTry}/{summary.total}
        </p>
      )}
    </section>
  )
}

/** Ses katmanları: the notes the learner played right, played back as a melody (a song's notes are the song). */
function MelodyCard({ melody, songs }: { melody: number[]; songs?: string[] }) {
  const [playing, setPlaying] = useState(-1)
  const cancel = useRef<() => void>(() => undefined)
  useEffect(() => () => cancel.current(), [])
  const listen = async () => {
    cancel.current()
    // The piano when its samples load; a soft synthesized tone otherwise.
    await initPiano().catch(() => undefined)
    let note = -1
    const { ms, cancel: stop } = playParts([{ notes: melody }], { noteMs: 380, onNote: () => setPlaying(++note) })
    const done = window.setTimeout(() => setPlaying(-1), ms + 200)
    cancel.current = () => {
      stop()
      clearTimeout(done)
      setPlaying(-1)
    }
  }
  return (
    <section className="card melody-card" data-melody={melody.length}>
      <h2>🎧 Çaldığın melodi</h2>
      {songs && songs.length > 0 && <p className="small muted">🎵 {songs.join(' · ')}</p>}
      <p className="melody-notes" aria-label="Çaldığın notalar">
        {melody.map((m, i) => (
          <span key={i} className={i === playing ? 'on' : ''}>
            {solfegeName(m)}
          </span>
        ))}
      </p>
      <button className="btn btn-secondary melody-play" onClick={() => void listen()}>
        {playing >= 0 ? '🔁 Baştan dinle' : '▶️ Melodini dinle'}
      </button>
    </section>
  )
}

/** Çift Kişilik Davul: each round, and how many answers had a rhythm of their own. */
function DuetCard({ duet }: { duet: DuetSummary }) {
  const free = duet.rounds.filter((r) => r.turn === 'free')
  return (
    <section className="card duet-card" data-duet>
      <h2>Davul düeti</h2>
      <div className="duet-rounds">
        {duet.rounds.map((r, i) => (
          <span
            key={i}
            className={`memory-dot ${r.ok ? 'played' : 'half'}`}
            title={`${i + 1}. tur: ${r.turn === 'echo' ? 'yankı' : 'cevap'} %${Math.round(r.score * 100)}`}
          />
        ))}
      </div>
      <p>
        {free.length > 0 && (
          <>
            Kendi ritminle verdiğin cevap: <b>{duet.ownRhythms}</b> / {free.length}
            {duet.ownRhythms === 0 && ' · bir dahaki sefere Notiş’ten farklı bir ritim dene!'}
            <br />
          </>
        )}
        {duet.meanOffsetMs !== null && <>Yankılarda ortalama zamanlaman: {describeOffset(duet.meanOffsetMs)}.</>}
      </p>
    </section>
  )
}

/** The longest runs remembered in Melodi Hafızası. */
function MemoryCard({ memory }: { memory: MemorySummary }) {
  if (memory.song)
    return (
      <section className="card memory-card">
        <h2>Şarkı Hafızası</h2>
        <p>
          🎼 <b>{memory.song.title}</b>: {memory.song.runs} dizinin <b>{memory.song.clean}</b> tanesini hatasız çaldın.
        </p>
        <p>
          {memory.song.lastClean
            ? `Son dizi (${memory.song.lastLabel.toLocaleLowerCase('tr')}) hatasız: şarkı ezberinde! 🎉`
            : `Son dizi (${memory.song.lastLabel.toLocaleLowerCase('tr')}) henüz hatasız değil; bir tur daha dene.`}
        </p>
      </section>
    )
  return (
    <section className="card memory-card">
      <h2>Hafıza</h2>
      <div className="memory-dots result">
        {Array.from({ length: memory.maxLength }, (_, i) => (
          <span
            key={i}
            className={`memory-dot ${i < memory.longestClean ? 'played' : i < memory.longest ? 'half' : ''}`}
          />
        ))}
      </div>
      <p>
        En uzun hatasız dizi: <b>{memory.longestClean}</b> / {memory.maxLength} nota
        {memory.longest > memory.longestClean && <> · hatayla tamamlanan en uzun dizi {memory.longest} nota</>}
      </p>
    </section>
  )
}

function handAdvice(right: HandStat, left: HandStat): string {
  const diff = right.accuracy - left.accuracy
  if (Math.abs(diff) < 0.1) return 'İki elin de benzer gidiyor, güzel denge!'
  return diff > 0
    ? 'Sol elin biraz geride: fa anahtarı derslerini tekrar etmek iyi gelir.'
    : 'Sağ elin biraz geride: sol anahtarı derslerini tekrar etmek iyi gelir.'
}

/** Kostüm dolabı: a costume this lesson opened, with a button to put it on. */
function NewCostumes({ costumes }: { costumes: Costume[] }) {
  const wearing = useProfile((s) => s.costume)
  const setCostume = useProfile((s) => s.setCostume)
  const first = costumes[0]
  return (
    <section className="card costume-new" data-new-costume={first.id}>
      <Mascot mood="cheer" size={84} costume={first.id} />
      <div>
        <h2>Yeni kostüm: {costumes.map((c) => `${c.icon} ${c.name}`).join(', ')}!</h2>
        <p className="small muted">Kostüm dolabı profilinde. Hemen giydirmek ister misin?</p>
        <button className="btn btn-small" disabled={wearing === first.id} onClick={() => setCostume(first.id)}>
          {wearing === first.id ? 'Notiş giydi 🎉' : `${first.name} giydir`}
        </button>
      </div>
    </section>
  )
}

function Comparison({ before, now }: { before: number | null; now: number }) {
  if (before === null) return null
  const diff = Math.round((now - before) * 100)
  const text =
    diff > 0
      ? `Önceki en iyin %${Math.round(before * 100)} idi, bu sefer ${diff} puan daha iyi!`
      : diff === 0
        ? `Önceki en iyinle aynı: %${Math.round(before * 100)}.`
        : `Önceki en iyin %${Math.round(before * 100)}. Bu sefer biraz geride kaldın, olur böyle.`
  return <p className={`compare ${diff > 0 ? 'up' : ''}`}>{text}</p>
}

/** Hayalet düellosu: the friend's record against this game's score; a win tells the friend. */
function DuelLine({ lesson, score, unit, trial }: { lesson: NoteLesson; score: number; unit: string; trial: boolean }) {
  const [duel] = useState(() => duelFor(lesson.id))
  const won = !!duel && score > duel.best
  useEffect(() => {
    if (duel && won && !trial) void sendBeat(duel.friendId, lesson.title)
  }, [duel, won, trial, lesson.title])
  if (!duel) return null
  return (
    <p className={`compare ${won ? 'up' : ''}`} data-duel={won}>
      {won
        ? `⚔️ Düelloyu kazandın! ${duel.name}: ${duel.best}${unit}, sen: ${score}${unit}. ${trial ? '' : 'Ona haber verdik.'}`
        : `⚔️ ${duel.name} bu kez önde: ${duel.best}${unit}, sen: ${score}${unit}. Tekrar dene!`}
    </p>
  )
}

export function ResultsScreen({
  lesson,
  summary,
  reward,
  trial,
  onRetry,
  onHome,
  onPractice,
  moves,
  tempo,
  onWorkshop,
}: Props) {
  const practiceNotes = [...new Set(summary.weakest.map((n) => n.midi))]
  const practiceClefs = new Set(summary.weakest.map((n) => n.clef))
  const practiceClef: Clef | 'grand' = practiceClefs.size === 1 ? [...practiceClefs][0] : 'grand'
  // On the grand staff a note name alone does not say which staff it was read on.
  const nameOf = (midi: number) => summary.noteNames?.[midi] ?? solfegeName(midi)
  const noteLabel = (n: { midi: number; clef: Clef }) =>
    summary.hands ? `${nameOf(n.midi)} (${CLEF_NAMES[n.clef]})` : nameOf(n.midi)
  // Scales and memory runs are not about reading: no "practise these notes" drill.
  const canPractice = !PATTERN_KINDS.includes(lesson.kind ?? 'drill')
  const leveledUp = reward.levelAfter > reward.levelBefore
  const [showLevelUp, setShowLevelUp] = useState(leveledUp)
  // An endless Salon game always ends with the hearts gone: it is judged by its record, not by stars.
  const endless = !!lesson.salon?.endless
  const newRecord = !!reward.record?.isNew && !trial
  const mood: MascotMood = endless
    ? newRecord
      ? 'cheer'
      : 'happy'
    : summary.placement
      ? summary.placement.opened.length
        ? 'cheer'
        : 'happy'
      : summary.failed || summary.stars === 0
        ? 'sad'
        : summary.stars >= 2
          ? 'cheer'
          : 'happy'

  useEffect(() => {
    const celebrate =
      newRecord ||
      !!summary.placement?.opened.length ||
      (!endless && !summary.failed && (summary.stars >= 2 || reward.goalJustReached || leveledUp))
    if (celebrate) {
      sfx.fanfare()
      burstConfetti()
    } else if (summary.failed && !endless) {
      sfx.fail()
    }
  }, [summary, reward, leveledUp, endless, newRecord])

  return (
    <div className="results">
      {trial && <p className="test-banner">🧪 Test: ders erken bitirildi, sonuç ilerlemeye yazılmadı.</p>}
      <AnimatePresence>
        {showLevelUp && (
          <motion.div
            className="overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowLevelUp(false)}
          >
            <motion.div
              className="overlay-card"
              initial={{ scale: 0.6, y: 40 }}
              animate={{ scale: 1, y: 0 }}
              transition={{ type: 'spring', stiffness: 260, damping: 18 }}
            >
              <Mascot mood="cheer" size={140} />
              <h2>Seviye {reward.levelAfter}!</h2>
              <p className="muted">Notiş seninle gurur duyuyor. Böyle devam!</p>
              <button className="btn" onClick={() => setShowLevelUp(false)}>
                Devam
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      <Mascot
        mood={mood}
        size={110}
        say={endless ? salonMessage(trial ? undefined : reward.record, summary) : summary.message}
        className="results-mascot"
      />
      {!lesson.salon && !summary.placement && (
        <div className="stars" aria-label={`${summary.stars} yıldız`}>
          {[1, 2, 3].map((i) => (
            <span
              key={i}
              className={`star ${i <= summary.stars ? 'on' : ''}`}
              style={{ animationDelay: `${i * 0.15}s` }}
            >
              ★
            </span>
          ))}
        </div>
      )}
      <h1>
        {summary.post?.mode === 'sprint'
          ? `Süre doldu: ${summary.post.firstTry} akor`
          : endless
            ? `Oyun bitti: ${summary.arcade?.score ?? 0} puan`
            : summary.placement
              ? 'Yerleştirme tamam!'
              : summary.boss
                ? summary.boss.defeated
                  ? `${summary.boss.name} yenildi!`
                  : `${summary.boss.name} kazandı`
                : summary.failed
                  ? 'Kalplerin bitti'
                  : `${lesson.title} tamamlandı!`}
      </h1>
      {!summary.failed && !lesson.salon && !summary.placement && (
        <Comparison before={reward.previousBestAccuracy} now={summary.accuracy} />
      )}
      {lesson.salon && <RecordCard record={trial ? undefined : reward.record} endless={endless} summary={summary} />}
      {lesson.salon && reward.record && (
        <DuelLine lesson={lesson} score={reward.record.score} unit={endless ? '' : '%'} trial={!!trial} />
      )}
      {!lesson.salon && summary.arcade && summary.arcade.bestCombo >= 5 && (
        <p className="compare up" data-combo={summary.arcade.bestCombo}>
          🔥 En uzun serin {summary.arcade.bestCombo} doğru üst üste
          {summary.arcade.surprises > 0 ? `, ${summary.arcade.surprises} sürpriz atlattın` : ''}.
        </p>
      )}
      {summary.arcade?.golden && (
        <p className="compare up" data-golden={summary.arcade.golden.caught}>
          🌟 {summary.arcade.golden.shown} {summary.post ? 'altın zarftan' : 'altın hedeften'}{' '}
          {summary.arcade.golden.caught} tanesini ilk denemede {summary.post ? 'doğru kutuya attın' : 'yakaladın'}
          {summary.arcade.golden.caught > 0 && !lesson.salon ? ', her biri bonus XP' : ''}.
        </p>
      )}
      {!trial && summary.ghost && (reward.ghost || summary.ghost.score > 0) && (
        <p
          className={`compare ${reward.ghost?.beaten === false ? '' : 'up'}`}
          data-ghost={reward.ghost?.beaten ?? 'new'}
        >
          {!reward.ghost
            ? '👻 Bu tur artık hayaletin: bir dahaki oyunda soluk bir kopyası seninle yarışacak.'
            : reward.ghost.beaten
              ? `👻 Hayaletini geçtin! Önceki en iyi turun ${reward.ghost.before}${summary.ghost.by === 'note' ? '%' : ' puan'}, yeni hayaletin bu tur.`
              : `👻 Hayalet bu kez önde kaldı (${reward.ghost.before}${summary.ghost.by === 'note' ? '%' : ' puan'}). Bir dahakine!`}
        </p>
      )}
      {summary.arcade?.melody && summary.arcade.melody.length >= 3 && (
        <MelodyCard melody={summary.arcade.melody} songs={summary.arcade.songs} />
      )}
      {summary.hinted && (
        <p className="compare" data-hinted={summary.hinted.count}>
          💡 {summary.hinted.count} notayı ipucu parıltısıyla buldun ({summary.hinted.notes.map(nameOf).join(', ')}).
          Bunlar ilk deneme sayılmadı; bir dahakine parıltıdan önce bulmayı dene.
        </p>
      )}

      {/* A test finish keeps nothing, so it shows no reward. */}
      {!trial && (
        <>
          <section className="card rewards">
            <div className="reward-xp">
              <span className="xp-big">
                <CountUp value={reward.xpGained} prefix="+" /> XP
              </span>
              <ul>
                {reward.xpLines
                  .filter((l) => l.xp > 0)
                  .map((l) => (
                    <li key={l.label}>
                      {l.label} <b>+{l.xp}</b>
                    </li>
                  ))}
              </ul>
            </div>
            <div className="reward-side">
              <div className={`reward-chip ${reward.streakExtended ? 'pop' : ''}`}>
                🔥 <b>{reward.streak}</b> günlük seri
              </div>
              <div className="reward-chip">
                <GoalRing value={reward.dailyXp} goal={reward.dailyGoal} size={28} />
                {reward.goalJustReached ? 'Günlük hedef tamam!' : `Bugün ${reward.dailyXp}/${reward.dailyGoal} XP`}
              </div>
              {reward.levelAfter > reward.levelBefore && (
                <div className="reward-chip pop">🎉 Seviye {reward.levelAfter}!</div>
              )}
            </div>
          </section>
        </>
      )}

      {!trial && <QuestCard quests={reward.quests} />}
      {!trial && <AdaptLine pace={reward.pace} tempo={tempo} />}
      {moves && (lesson.kind === 'mix' || lesson.kind === 'placement') && <ReviewCard moves={moves} full />}

      {reward.newBadges.length > 0 && (
        <section className="card badges-new">
          <h2>Yeni rozet{reward.newBadges.length > 1 ? 'ler' : ''}!</h2>
          <div className="badge-row">
            {reward.newBadges.map((b) => (
              <div key={b.id} className="badge earned pop">
                <span className="badge-icon">{b.icon}</span>
                <b>{b.title}</b>
                <span className="small muted">{b.description}</span>
              </div>
            ))}
          </div>
        </section>
      )}
      {!trial && reward.costumes && <NewCostumes costumes={reward.costumes} />}

      {summary.timing ? (
        <div className="stat-row">
          <div className="stat">
            <span className="stat-value">{pct(summary.accuracy)}</span>
            <span className="stat-label">Ritim puanı</span>
          </div>
          <div className="stat">
            <span className="stat-value">
              {pct((summary.timing.counts.perfect + summary.timing.counts.good) / Math.max(1, summary.timing.notes))}
            </span>
            <span className="stat-label">Zamanında</span>
          </div>
          <div className="stat">
            <span className="stat-value">{summary.timing.counts.miss}</span>
            <span className="stat-label">Kaçırılan</span>
          </div>
        </div>
      ) : summary.post ? (
        <div className="stat-row" data-post={summary.post.mode}>
          <div className="stat">
            <span className="stat-value">
              {summary.post.mode === 'sprint' ? summary.post.firstTry : summary.post.delivered}
            </span>
            <span className="stat-label">{summary.post.mode === 'sprint' ? 'Okunan akor' : 'Teslim edilen'}</span>
          </div>
          <div className="stat">
            <span className="stat-value">
              {summary.post.mode === 'sprint' ? pct(summary.accuracy) : summary.post.lost}
            </span>
            <span className="stat-label">{summary.post.mode === 'sprint' ? 'İlk bakışta doğru' : 'Kayıp mektup'}</span>
          </div>
          <div className="stat">
            <span className="stat-value">{secs(summary.reading?.avgMs ?? null)}</span>
            <span className="stat-label">Okuma süresi</span>
          </div>
        </div>
      ) : summary.reading ? (
        <div className="stat-row">
          <div className="stat">
            <span className="stat-value">{pct(summary.accuracy)}</span>
            <span className="stat-label">İlk bakışta doğru</span>
          </div>
          <div className="stat">
            <span className="stat-value">
              {summary.firstTry}/{summary.total}
            </span>
            <span className="stat-label">Doğru soru</span>
          </div>
          <div className="stat">
            <span className="stat-value">{secs(summary.reading.avgMs)}</span>
            <span className="stat-label">Okuma süresi</span>
          </div>
        </div>
      ) : summary.quiz ? (
        <div className="stat-row">
          <div className="stat">
            <span className="stat-value">{pct(summary.accuracy)}</span>
            <span className="stat-label">İlk denemede doğru</span>
          </div>
          <div className="stat">
            <span className="stat-value">
              {summary.firstTry}/{summary.total}
            </span>
            <span className="stat-label">Doğru soru</span>
          </div>
          <div className="stat">
            <span className="stat-value">{summary.totalMistakes}</span>
            <span className="stat-label">Yanlış cevap</span>
          </div>
        </div>
      ) : (
        <div className="stat-row">
          <div className="stat">
            <span className="stat-value">{pct(summary.accuracy)}</span>
            <span className="stat-label">İlk denemede doğru</span>
          </div>
          <div className="stat">
            <span className="stat-value">{secs(summary.avgReactionMs)}</span>
            <span className="stat-label">Ortalama tepki</span>
          </div>
          <div className="stat">
            <span className="stat-value">{summary.totalMistakes}</span>
            <span className="stat-label">Yanlış basış</span>
          </div>
        </div>
      )}

      {summary.timing && <TimingCard timing={summary.timing} />}

      <section className="card">
        <h2>Konulara göre başarı</h2>
        {summary.perCategory.map((c) => (
          <div key={c.id} className="topic-row">
            <span>{c.label}</span>
            <Bar value={c.accuracy} />
            <span className="topic-pct">{pct(c.accuracy)}</span>
          </div>
        ))}
      </section>

      {summary.quiz && summary.quiz.missed.length > 0 && (
        <section className="card quiz-card">
          <h2>Bir daha göz at</h2>
          <ul className="weak-list">
            {summary.quiz.missed.map((m) => (
              <li key={m}>{m}</li>
            ))}
          </ul>
        </section>
      )}
      {summary.reading && (
        <ReadingCard reading={summary.reading} onWorkshop={lesson.bridge && !trial ? onWorkshop : undefined} />
      )}
      {summary.chords && <ChordCard chords={summary.chords} />}
      {summary.scale && (
        <ScaleCard scale={summary.scale} arpeggio={lesson.kind === 'arpeggio' || lesson.kind === 'surf'} />
      )}
      {summary.ear && <EarCard ear={summary.ear} />}
      {summary.memory && <MemoryCard memory={summary.memory} />}
      {summary.duet && <DuetCard duet={summary.duet} />}
      {summary.boss && <BossCard boss={summary.boss} look={lesson.boss?.look} />}
      {summary.placement && <PlacementCard placement={summary.placement} />}
      {summary.sight && <SightResultCard sight={summary.sight} reward={trial ? undefined : reward.sight} />}
      {summary.touch && <TouchCard touch={summary.touch} />}
      {summary.song && <SongCard song={summary.song} />}
      {summary.tempoLadder && <TempoLadderCard ladder={summary.tempoLadder} />}

      {(summary.hands || summary.sync) && <HandsCard hands={summary.hands} sync={summary.sync} />}

      {summary.weakest.length > 0 && (
        <section className="card">
          <h2>Biraz daha çalışalım</h2>
          <ul className="weak-list">
            {summary.weakest.map((n) => (
              <li key={`${n.clef}${n.midi}`}>
                <b>{noteLabel(n)}</b>: {n.shown} kez çıktı, {n.firstTry} kez ilk denemede bildin
                {n.confusedWith[0] && <> · genelde {nameOf(n.confusedWith[0].midi)} ile karıştırdın</>}
              </li>
            ))}
          </ul>
          {canPractice && practiceNotes.length >= 2 && (
            <button className="btn btn-small practice-btn" onClick={() => onPractice(practiceNotes, practiceClef)}>
              Bu notaları çalış
            </button>
          )}
        </section>
      )}

      {summary.perNote.length > 0 && (
        <section className="card">
          <h2>Nota nota sonuçlar</h2>
          <div className="note-grid">
            {summary.perNote.map((n) => (
              <div key={`${n.clef}${n.midi}`} className="note-cell">
                <span className="note-name">{noteLabel(n)}</span>
                <Bar value={n.accuracy} />
                <span className="small muted">
                  {pct(n.accuracy)} · {secs(n.avgReactionMs)}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {moves && lesson.kind !== 'mix' && lesson.kind !== 'placement' && <ReviewCard moves={moves} full={false} />}

      <div className="actions">
        <button className="btn btn-secondary" onClick={onHome}>
          {lesson.salon ? 'Salona dön' : isReadingId(lesson.id) ? 'Atölye’ye dön' : 'Derslere dön'}
        </button>
        <button className="btn" onClick={onRetry}>
          Tekrar oyna
        </button>
      </div>
    </div>
  )
}
