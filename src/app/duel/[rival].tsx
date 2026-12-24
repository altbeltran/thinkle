import { router, useLocalSearchParams } from 'expo-router';
import { Clock, Gamepad2, Gauge, Play, Swords, X } from 'lucide-react-native';
import { useCallback, useEffect, useRef, useState } from 'react';
import { BackHandler, Pressable, StyleSheet, View } from 'react-native';

import { PowerRow, type PowerNote } from '@/components/duel/PowerRow';
import { RivalDesk, type DeskState } from '@/components/duel/RivalDesk';
import { GAME_BODIES } from '@/components/game/bodies';
import { ComboGlow } from '@/components/game/ComboGlow';
import { Countdown } from '@/components/game/Countdown';
import { FeedbackToast, type FeedbackState } from '@/components/game/FeedbackToast';
import { Hud, type HudPop } from '@/components/game/Hud';
import type { AnswerExtra } from '@/components/game/types';
import { PlusGate } from '@/components/plus/PlusGate';
import { Mo } from '@/components/Mo';
import { MATCH_MONSTER, Student, StudentFace } from '@/components/Student';
import { Monster, type MonsterMood } from '@/components/story/Monster';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Screen } from '@/components/ui/Screen';
import {
  DUEL_MAX_POWER,
  DUEL_TIME_MS,
  getRival,
  isRivalUnlocked,
  nextRival,
  rivalAnswers,
  rivalDelayMs,
  type DuelResultKind,
  type Rival,
} from '@/duel/rules';
import { rivalQuestion } from '@/duel/rivalQuestions';
import { botTug, pull, tugResult, type Tug } from '@/match/tug';
import { getGame, isGameId, type GameDefinition } from '@/games/registry';
import { answerEvents, comboMultiplier, feedbackFor, finalizeSession, speedBonus } from '@/games/scoring';
import { useCompactLayout } from '@/hooks/useCompactLayout';
import { useGameClock } from '@/hooks/useGameClock';
import { answerFeedback, haptic, playSound, preloadGameSounds } from '@/lib/feedback';
import { noOutcome } from '@/progression/profile';
import { canMeetRival } from '@/plus/access';
import { useDuel } from '@/store/duel';
import { useAccess } from '@/store/entitlements';
import { useProgress } from '@/store/progress';
import { useLastSession } from '@/store/session';
import { useSettings } from '@/store/settings';
import { getMonster } from '@/monsters/catalog';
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
  const access = useAccess();
  const [phase, setPhase] = useState<Phase>(params.autostart === '1' ? 'countdown' : 'intro');

  if (rival && !canMeetRival(access, rival.id)) return <PlusGate what={rival.name} backTo="/rivals" />;

  if (!rival || !game || !isRivalUnlocked(rival.id, wins)) {
    return (
      <Screen contentStyle={{ alignItems: 'center', justifyContent: 'center', flex: 1 }}>
        <Mo mood="curious" size={140} />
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
        <Countdown
          hue="coral"
          onDone={() => setPhase('playing')}
          rival={{
            name: rival.name,
            art: <Monster monster={getMonster(rival.monsterId)} mood="freed" size={124} />,
          }}
        />
      ) : (
        <DuelRound rival={rival} game={game} />
      )}
    </View>
  );
}

/** One-screen face-off: you and Mo vs the rival, their greeting, and what the duel is. */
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
          <Student mood="excited" size={Math.round(124 * MATCH_MONSTER)} />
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

function DuelRound({ rival, game }: { rival: Rival; game: GameDefinition }) {
  const monster = getMonster(rival.monsterId);
  const colorHelper = useSettings((s) => s.colorHelper);
  const recordSession = useProgress((s) => s.recordSession);
  const recordDuel = useDuel((s) => s.recordDuel);
  const setLast = useLastSession((s) => s.setLast);

  // You are side a, the rival is side b. The ref is the truth; the state is what's drawn.
  const [tug, setTug] = useState<Tug>(botTug);
  const tugRef = useRef(tug);
  const session = tug.sides.a;
  const power = tug.power;
  const [rivalTurn, setRivalTurn] = useState(0);
  const [rivalNote, setRivalNote] = useState<PowerNote | null>(null);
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
      const { power: finalPower, sides } = tugRef.current;
      const kind = tugResult(tugRef.current, 'a', true)!;
      const result = finalizeSession(sides.a, {
        gameId: game.id,
        mode: 'duel',
        difficulty: rival.difficulty,
        durationMs: elapsed,
        finishedAt: Date.now(),
      });
      const outcome = result.attempts > 0 ? recordSession(result) : noOutcome(useProgress.getState().xp);
      const firstWin = kind === 'win' && (useDuel.getState().wins[rival.id] ?? 0) === 0;
      if (result.attempts > 0 || sides.b.attempts > 0) recordDuel(rival.id, kind);
      setLast(result, outcome, {
        duel: {
          rivalId: rival.id,
          game: game.id,
          result: kind,
          power: finalPower,
          playerCorrect: result.correct,
          rivalCorrect: sides.b.correct,
          rivalAttempts: sides.b.attempts,
          knockout: !timeUp && (finalPower === 0 || finalPower === DUEL_MAX_POWER),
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
    preloadGameSounds([game.id]);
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
    const kind = tugResult(tugRef.current, 'a', false);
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
    const question = rivalQuestion(game.id, rival.difficulty, tugRef.current.sides.b.correct, Math.random);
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
      const { tug: next, hit } = pull(tugRef.current, 'b', { correct, difficulty: rival.difficulty });
      tugRef.current = next;
      setTug(next);
      const pid = ++popId.current;
      setDesk({ id: deskId, question, status: correct ? 'right' : 'wrong', thinkMs: 0 });
      if (correct) {
        setRivalPop({ id: pid, text: `+${hit}` });
        setRivalNote({ id: pid, text: hit > 1 ? 'Combo!' : 'Got one!', good: true });
        checkKnockout();
      } else {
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
      if (finished.current || tugResult(tugRef.current, 'a', false)) return;
      const prev = tugRef.current.sides.a;
      const quick = correct ? speedBonus(extra?.answerMs) : 0;
      const { tug: pulled, hit } = pull(tugRef.current, 'a', {
        correct,
        difficulty: rival.difficulty,
        ...extra,
        bonus: (extra?.bonus ?? 0) + quick,
      });
      const next = pulled.sides.a;
      const events = answerEvents(prev, next, false);
      tugRef.current = pulled;
      setTug(pulled);
      answerFeedback(correct, next.streak);
      if (events.gained > 0) setScorePop({ id: next.attempts, text: `+${events.gained}` });
      const id = next.attempts;
      if (!correct) {
        setFeedback({ id, tone: 'gentle', text: feedbackFor(false, next.streak, Math.random) });
        return;
      }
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
      <Screen background={palette.coral.soft} decorated={false} tight={short} contentStyle={styles.fill}>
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

        <View style={styles.bars}>
          <PowerRow
            avatar={<StudentFace mood={ending === 'lose' ? 'encouraging' : 'happy'} size={40} cheerKey={youPop?.id} />}
            name="You"
            power={power}
            hue="lavender"
            pop={youPop}
            note={null}
            // Small phones have no room for a row of its own.
            says={short ? feedback : null}
          />
          <PowerRow
            avatar={<Monster monster={monster} mood={rivalMood} size={40} hitKey={hitKey} animated={false} friendly />}
            name={rival.name}
            power={rivalPower}
            hue="coral"
            pop={rivalPop}
            note={rivalNote}
            below={<RivalDesk name={rival.name} desk={desk} paused={frozen} colorHelper={colorHelper} />}
          />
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

      <ComboGlow multiplier={comboMultiplier(session.streak)} />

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
        <Mo mood="encouraging" size={96} animated={false} />
      </Dialog>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flexGrow: 1 },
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
