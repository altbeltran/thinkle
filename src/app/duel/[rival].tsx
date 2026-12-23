import { router, useLocalSearchParams } from 'expo-router';
import { Clock, Gamepad2, Gauge, Play, Swords, X } from 'lucide-react-native';
import { useCallback, useEffect, useRef, useState } from 'react';
import { BackHandler, Pressable, StyleSheet, View } from 'react-native';

import { RivalDesk, type DeskState } from '@/components/duel/RivalDesk';
import { GAME_BODIES } from '@/components/game/bodies';
import { Countdown } from '@/components/game/Countdown';
import { FeedbackToast, type FeedbackState } from '@/components/game/FeedbackToast';
import { FloatAway, Hud, type HudPop } from '@/components/game/Hud';
import type { AnswerExtra } from '@/components/game/types';
import { Mascot, MO_MATCH_MONSTER } from '@/components/Mascot';
import { Monster, type MonsterMood } from '@/components/story/Monster';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Screen } from '@/components/ui/Screen';
import {
  DUEL_MAX_POWER,
  DUEL_START_POWER,
  DUEL_TIME_MS,
  duelResult,
  getRival,
  isRivalUnlocked,
  nextRival,
  playerHit,
  push,
  rivalAnswers,
  rivalDelayMs,
  rivalHit,
  type DuelResultKind,
  type Rival,
} from '@/duel/rules';
import { rivalQuestion } from '@/duel/rivalQuestions';
import { getGame, isGameId, type GameDefinition } from '@/games/registry';
import {
  answerEvents,
  applyAnswer,
  comboMultiplier,
  feedbackFor,
  finalizeSession,
  initialSession,
  speedBonus,
  type SessionState,
} from '@/games/scoring';
import { useCompactLayout } from '@/hooks/useCompactLayout';
import { useGameClock } from '@/hooks/useGameClock';
import { answerFeedback, haptic, playSound, preloadGameSounds } from '@/lib/feedback';
import { noOutcome } from '@/progression/profile';
import { useDuel } from '@/store/duel';
import { useProgress } from '@/store/progress';
import { useLastSession } from '@/store/session';
import { useSettings } from '@/store/settings';
import { getMonster } from '@/story/chapters';
import { colors, fonts, palette, radius, shadows, spacing } from '@/theme/tokens';

const LEVEL_LABEL = { easy: 'Easy', medium: 'Medium', hard: 'Hard' } as const;
/** How long the rival's last answer stays on its desk before the next question shows. */
const DESK_REVEAL_MS = 1000;

type Phase = 'intro' | 'countdown' | 'playing';

function toLobby() {
  if (router.canGoBack()) router.back();
  else router.replace('/rivals');
}

export default function DuelScreen() {
  const params = useLocalSearchParams<{ rival: string; game?: string; autostart?: string }>();
  const rival = getRival(params.rival ?? '');
  const game = isGameId(params.game ?? '') ? getGame(params.game!) : undefined;
  const wins = useDuel((s) => s.wins);
  const [phase, setPhase] = useState<Phase>(params.autostart === '1' ? 'countdown' : 'intro');

  if (!rival || !game || !isRivalUnlocked(rival.id, wins)) {
    return (
      <Screen contentStyle={{ alignItems: 'center', justifyContent: 'center', flex: 1 }}>
        <Mascot mood="curious" />
        <AppText variant="heading" center>
          {rival && game ? 'This rival is still locked.' : "Hmm, Mo can't find that duel."}
        </AppText>
        <Button label="Back to rivals" onPress={() => router.replace('/rivals')} />
      </Screen>
    );
  }

  if (phase === 'intro') {
    return <DuelIntro rival={rival} game={game} onStart={() => setPhase('countdown')} />;
  }

  return (
    <View style={{ flex: 1, backgroundColor: palette.coral.soft }}>
      {phase === 'countdown' ? (
        <Countdown hue="coral" onDone={() => setPhase('playing')} />
      ) : (
        <DuelRound rival={rival} game={game} />
      )}
    </View>
  );
}

/** One-screen face-off: Mo vs the rival, their greeting, and what the duel is. */
function DuelIntro({ rival, game, onStart }: { rival: Rival; game: GameDefinition; onStart: () => void }) {
  const monster = getMonster(rival.monsterId);
  return (
    <Screen background={palette.coral.soft} scroll={false} contentStyle={{ gap: spacing.md }}>
      <View style={styles.top}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back to rivals"
          onPress={toLobby}
          hitSlop={6}
          style={styles.round}>
          <X size={24} color={colors.text} strokeWidth={2.6} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <AppText variant="caption" color={palette.coral.deep} style={{ fontFamily: fonts.black }}>
            {`DUEL · ${rival.title.toUpperCase()}`}
          </AppText>
          <AppText variant="heading">{`You vs ${rival.name}`}</AppText>
        </View>
      </View>

      <View style={styles.faceoff}>
        <View style={styles.actor}>
          <Mascot mood="excited" size={Math.round(124 * MO_MATCH_MONSTER)} />
          <AppText variant="label" color={palette.lavender.deep} style={{ fontFamily: fonts.black }}>
            You & Mo
          </AppText>
        </View>
        <AppText color={palette.coral.deep} style={styles.vs}>
          VS
        </AppText>
        <View style={styles.actor}>
          <Monster monster={monster} mood="freed" size={124} />
          <AppText variant="label" style={{ fontFamily: fonts.black }}>
            {rival.name}
          </AppText>
        </View>
      </View>

      <View style={[styles.say, shadows.soft]} accessible accessibilityLabel={`${rival.name} says: ${rival.hello}`}>
        <View style={styles.sayTag}>
          <AppText variant="caption" color="#FFFFFF" style={{ fontFamily: fonts.black }}>
            {rival.name}
          </AppText>
        </View>
        <AppText style={{ fontFamily: fonts.bold }}>{rival.hello}</AppText>
      </View>

      <View style={styles.chips}>
        <Chip icon={Gamepad2} text={game.name} />
        <Chip icon={Clock} text={`${DUEL_TIME_MS / 1000}s`} />
        <Chip icon={Gauge} text={LEVEL_LABEL[rival.difficulty]} />
      </View>
      <AppText variant="caption" center color={colors.textMuted}>
        Right answers drain their bar. Theirs fill it back up. Empty it to win — streaks hit harder!
      </AppText>

      <Button label="Start duel!" icon={Swords} hue="coral" size="lg" onPress={onStart} />
    </Screen>
  );
}

function Chip({ icon: Icon, text }: { icon: typeof Clock; text: string }) {
  return (
    <View style={styles.chip}>
      <Icon size={15} color={palette.coral.deep} strokeWidth={2.5} />
      <AppText variant="caption" style={{ fontFamily: fonts.heavy }}>
        {text}
      </AppText>
    </View>
  );
}

interface RivalNote {
  id: number;
  text: string;
  good: boolean;
}

function DuelRound({ rival, game }: { rival: Rival; game: GameDefinition }) {
  const monster = getMonster(rival.monsterId);
  const colorHelper = useSettings((s) => s.colorHelper);
  const recordSession = useProgress((s) => s.recordSession);
  const recordDuel = useDuel((s) => s.recordDuel);
  const setLast = useLastSession((s) => s.setLast);

  const [session, setSession] = useState<SessionState>(initialSession);
  const sessionRef = useRef(session);
  const [power, setPower] = useState(DUEL_START_POWER);
  const powerRef = useRef(DUEL_START_POWER);
  const rivalStats = useRef({ correct: 0, attempts: 0, streak: 0 });
  const [rivalTurn, setRivalTurn] = useState(0);
  const [rivalNote, setRivalNote] = useState<RivalNote | null>(null);
  const [desk, setDesk] = useState<DeskState | null>(null);
  const deskSeq = useRef(0);
  const [youPop, setYouPop] = useState<HudPop | null>(null);
  const [rivalPop, setRivalPop] = useState<HudPop | null>(null);
  const [rivalMood, setRivalMood] = useState<MonsterMood>('freed');
  const [hitKey, setHitKey] = useState(0);
  const [scorePop, setScorePop] = useState<HudPop | null>(null);
  const [feedback, setFeedback] = useState<FeedbackState | null>(null);
  const [paused, setPaused] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [ending, setEnding] = useState<DuelResultKind | null>(null);
  const finished = useRef(false);
  const lastTickSecond = useRef<number | null>(null);
  const popId = useRef(0);

  const finishRef = useRef<(timeUp: boolean) => void>(() => {});
  const clock = useGameClock(
    DUEL_TIME_MS,
    () => finishRef.current(true),
    () => setPaused(true),
  );

  const finish = useCallback(
    (timeUp: boolean) => {
      if (finished.current) return;
      finished.current = true;
      const elapsed = clock.stop();
      const kind = duelResult(powerRef.current, true)!;
      const result = finalizeSession(sessionRef.current, {
        gameId: game.id,
        mode: 'duel',
        difficulty: rival.difficulty,
        durationMs: elapsed,
        finishedAt: Date.now(),
      });
      const outcome = result.attempts > 0 ? recordSession(result) : noOutcome(useProgress.getState().xp);
      const firstWin = kind === 'win' && (useDuel.getState().wins[rival.id] ?? 0) === 0;
      if (result.attempts > 0 || rivalStats.current.attempts > 0) recordDuel(rival.id, kind);
      setLast(result, outcome, {
        duel: {
          rivalId: rival.id,
          game: game.id,
          result: kind,
          power: powerRef.current,
          playerCorrect: result.correct,
          rivalCorrect: rivalStats.current.correct,
          rivalAttempts: rivalStats.current.attempts,
          knockout: !timeUp && (powerRef.current === 0 || powerRef.current === DUEL_MAX_POWER),
          unlockedRivalId: firstWin ? (nextRival(rival.id)?.id ?? null) : null,
        },
      });
      router.replace('/duel-result');
    },
    [clock, game.id, rival, recordSession, recordDuel, setLast],
  );

  useEffect(() => {
    finishRef.current = finish;
  });

  useEffect(() => {
    preloadGameSounds();
    clock.start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (clock.remaining === null || !clock.running) return;
    const s = Math.ceil(clock.remaining / 1000);
    if (s <= 5 && s > 0 && lastTickSecond.current !== s) {
      lastTickSecond.current = s;
      playSound(s === 1 ? 'tickLast' : 'tick');
    }
  }, [clock.remaining, clock.running]);

  // A knockout: let the last hit land, then show the result.
  useEffect(() => {
    if (!ending) return;
    const id = setTimeout(() => finishRef.current(false), 900);
    return () => clearTimeout(id);
  }, [ending]);

  // The rival's hurt face fades back to its smile.
  useEffect(() => {
    if (!hitKey) return;
    const id = setTimeout(() => setRivalMood('freed'), 380);
    return () => clearTimeout(id);
  }, [hitKey]);

  useEffect(() => {
    if (!rivalNote) return;
    const id = setTimeout(() => setRivalNote(null), 1100);
    return () => clearTimeout(id);
  }, [rivalNote]);

  const { pause } = clock;
  const checkKnockout = useCallback(() => {
    const kind = duelResult(powerRef.current, false);
    if (!kind) return false;
    pause();
    setEnding(kind);
    if (kind === 'win') {
      playSound('levelUp');
      haptic('celebrate');
    }
    return true;
  }, [pause]);

  const frozen = paused || leaving || ending !== null;

  // The rival answers on its own, one "think" at a time: it gets a real question from
  // the same game, thinks, then answers (right or wrong). Its desk shows all of it.
  // Pausing cancels the current think.
  useEffect(() => {
    if (frozen) return;
    const delay = rivalDelayMs(rival, game.id, Math.random);
    const question = rivalQuestion(game.id, rival.difficulty, rivalStats.current.correct, Math.random);
    const correct = rivalAnswers(rival, Math.random);
    const deskId = ++deskSeq.current;
    // Keep the last answer up for a moment, then show the new question for the rest of the think.
    const showAt = rivalTurn === 0 ? 0 : Math.min(DESK_REVEAL_MS, Math.round(delay * 0.4));
    const show = setTimeout(
      () => setDesk({ id: deskId, question, status: 'thinking', thinkMs: delay - showAt }),
      showAt,
    );
    const id = setTimeout(() => {
      if (finished.current) return;
      const stats = rivalStats.current;
      stats.attempts += 1;
      const pid = ++popId.current;
      setDesk({ id: deskId, question, status: correct ? 'right' : 'wrong', thinkMs: 0 });
      if (correct) {
        stats.correct += 1;
        stats.streak += 1;
        const hit = rivalHit(stats.streak);
        powerRef.current = push(powerRef.current, -hit);
        setPower(powerRef.current);
        setRivalPop({ id: pid, text: `+${hit}` });
        setRivalNote({ id: pid, text: hit > 1 ? `Combo! +${hit}` : 'Got one!', good: true });
        checkKnockout();
      } else {
        stats.streak = 0;
        setRivalNote({ id: pid, text: 'Missed!', good: false });
      }
      setRivalTurn((t) => t + 1);
    }, delay);
    return () => {
      clearTimeout(show);
      clearTimeout(id);
    };
  }, [frozen, rivalTurn, rival, game.id, checkKnockout]);

  const onAnswer = useCallback(
    (correct: boolean, extra?: AnswerExtra) => {
      if (finished.current || duelResult(powerRef.current, false)) return;
      const prev = sessionRef.current;
      const quick = correct ? speedBonus(extra?.answerMs) : 0;
      const next = applyAnswer(prev, {
        correct,
        difficulty: rival.difficulty,
        ...extra,
        bonus: (extra?.bonus ?? 0) + quick,
      });
      const events = answerEvents(prev, next, false);
      sessionRef.current = next;
      setSession(next);
      answerFeedback(correct, next.streak);
      if (events.gained > 0) setScorePop({ id: next.attempts, text: `+${events.gained}` });
      const id = next.attempts;
      if (!correct) {
        setFeedback({ id, tone: 'gentle', text: feedbackFor(false, next.streak, Math.random) });
        return;
      }
      const hit = playerHit(next.streak);
      powerRef.current = push(powerRef.current, hit);
      setPower(powerRef.current);
      setYouPop({ id: ++popId.current, text: `+${hit}` });
      setRivalMood('hit');
      setHitKey((k) => k + 1);
      if (checkKnockout()) {
        setFeedback({ id, tone: 'level', text: 'Knockout!' });
        return;
      }
      if (events.comboUp) {
        setFeedback({ id, tone: 'combo', text: `Combo! Hits ×${Math.min(events.comboUp, 3)}` });
        setTimeout(() => playSound('combo'), 140);
        haptic('celebrate');
      } else if (quick >= 5) {
        setFeedback({ id, tone: 'quick', text: `Lightning! +${quick}` });
      } else {
        setFeedback({ id, tone: 'correct', text: feedbackFor(true, next.streak, Math.random) });
      }
    },
    [rival.difficulty, checkKnockout],
  );

  useEffect(() => {
    if (!feedback) return;
    const id = setTimeout(
      () => setFeedback(null),
      feedback.tone === 'correct' || feedback.tone === 'gentle' ? 900 : 1300,
    );
    return () => clearTimeout(id);
  }, [feedback]);

  const openLeave = useCallback(() => {
    if (finished.current || ending) return;
    clock.pause();
    setLeaving(true);
  }, [clock, ending]);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      openLeave();
      return true;
    });
    return () => sub.remove();
  }, [openLeave]);

  const resume = () => {
    setLeaving(false);
    setPaused(false);
    clock.start();
  };

  const Body = GAME_BODIES[game.id];
  const rivalPower = DUEL_MAX_POWER - power;
  const { short } = useCompactLayout();

  return (
    <View style={{ flex: 1 }}>
      <Screen background={palette.coral.soft} decorated={false} tight={short}>
        <Hud
          hue="coral"
          remainingMs={clock.remaining}
          durationMs={DUEL_TIME_MS}
          elapsedMs={clock.elapsed}
          score={session.score}
          streak={session.streak}
          multiplier={comboMultiplier(session.streak)}
          scorePop={scorePop}
          timePop={null}
          onClose={openLeave}
        />

        <View>
          <View style={styles.bars}>
            <PowerRow
              avatar={<Mascot mood={ending === 'lose' ? 'encouraging' : 'happy'} size={40} animated={false} />}
              name="You"
              power={power}
              hue="lavender"
              pop={youPop}
              note={null}
            />
            <PowerRow
              avatar={
                <Monster monster={monster} mood={rivalMood} size={40} hitKey={hitKey} animated={false} friendly />
              }
              name={rival.name}
              power={rivalPower}
              hue="coral"
              pop={rivalPop}
              note={rivalNote}
              below={<RivalDesk name={rival.name} desk={desk} paused={frozen} colorHelper={colorHelper} />}
            />
          </View>
          {short ? (
            // No room for its own row on small phones: the toast floats over the bars.
            <View style={styles.toastOver} pointerEvents="none">
              <FeedbackToast feedback={feedback} />
            </View>
          ) : null}
        </View>

        {short ? null : <FeedbackToast feedback={feedback} />}
        <Body
          difficulty={rival.difficulty}
          paused={frozen}
          correctSoFar={session.correct}
          colorHelper={colorHelper}
          hue={game.hue}
          onAnswer={onAnswer}
        />
      </Screen>

      {paused && !leaving ? (
        <View style={styles.overlay} accessibilityViewIsModal>
          <Monster monster={monster} mood="freed" size={110} />
          <AppText variant="title" center>
            Paused
          </AppText>
          <AppText center color={colors.textMuted}>
            {`${rival.name} is waiting too. The clock is stopped.`}
          </AppText>
          <Button label="Keep dueling" icon={Play} hue="coral" onPress={resume} />
        </View>
      ) : null}

      <Dialog
        visible={leaving}
        title="Leave this duel?"
        message={`This duel won't count. ${rival.name} will be ready for a rematch any time!`}
        confirmLabel="Keep dueling"
        onConfirm={resume}
        onDismiss={resume}
        cancelLabel="Leave duel"
        onCancel={() => {
          finished.current = true;
          clock.stop();
          setLeaving(false);
          toLobby();
        }}>
        <Mascot mood="encouraging" size={96} animated={false} />
      </Dialog>
    </View>
  );
}

function PowerRow({
  avatar,
  name,
  power,
  hue,
  pop,
  note,
  below,
}: {
  avatar: React.ReactNode;
  name: string;
  power: number;
  hue: 'lavender' | 'coral';
  pop: HudPop | null;
  note: RivalNote | null;
  /** Extra content under the bar (the rival's desk). */
  below?: React.ReactNode;
}) {
  return (
    <View style={styles.row}>
      <View style={styles.avatar}>{avatar}</View>
      <View style={{ flex: 1, gap: 3 }}>
        <View style={styles.rowHead}>
          <AppText variant="label" numberOfLines={1} style={{ flex: 1, fontFamily: fonts.black }}>
            {name}
          </AppText>
          {note ? (
            <AppText
              variant="caption"
              color={note.good ? palette.coral.deep : colors.textMuted}
              style={{ fontFamily: fonts.heavy }}
              accessibilityLiveRegion="polite">
              {note.text}
            </AppText>
          ) : null}
          <AppText
            variant="caption"
            color={colors.textMuted}
            style={{ fontFamily: fonts.bold, minWidth: 34, textAlign: 'right' }}>
            {`${power}/${DUEL_MAX_POWER}`}
          </AppText>
        </View>
        <View>
          <ProgressBar
            value={power / DUEL_MAX_POWER}
            hue={hue}
            height={12}
            label={`${name} power: ${power} of ${DUEL_MAX_POWER}`}
          />
          {pop ? <FloatAway key={pop.id} text={pop.text} color={palette[hue].deep} /> : null}
        </View>
        {below}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  round: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  faceoff: {
    flex: 1,
    minHeight: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
  },
  actor: { alignItems: 'center', flexShrink: 1 },
  vs: { fontFamily: fonts.black, fontSize: 28, lineHeight: 34 },
  say: {
    backgroundColor: colors.surface,
    borderWidth: 2.5,
    borderColor: palette.coral.base,
    borderRadius: radius.lg,
    borderTopRightRadius: 6,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.lg,
    paddingBottom: spacing.sm,
    marginTop: 10,
  },
  sayTag: {
    position: 'absolute',
    top: -13,
    right: 14,
    backgroundColor: palette.coral.deep,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 6 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.surface,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.pill,
  },
  bars: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: palette.coral.base,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    gap: 6,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  toastOver: { ...StyleSheet.absoluteFill, justifyContent: 'center', zIndex: 5 },
  avatar: { width: 40, height: 40 },
  rowHead: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  overlay: {
    ...StyleSheet.absoluteFill,
    padding: spacing.xl,
    backgroundColor: 'rgba(255,253,248,0.97)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    zIndex: 20,
  },
});
