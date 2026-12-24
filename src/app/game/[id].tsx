import { router, useLocalSearchParams } from 'expo-router';
import { Play } from 'lucide-react-native';
import { useCallback, useEffect, useRef, useState } from 'react';
import { BackHandler, StyleSheet, View } from 'react-native';

import { AbilityBar, type AbilitySlot, type ActiveAbility } from '@/components/game/AbilityBar';
import { GAME_BODIES } from '@/components/game/bodies';
import { ComboGlow } from '@/components/game/ComboGlow';
import { Countdown } from '@/components/game/Countdown';
import type { FeedbackState } from '@/components/game/FeedbackToast';
import { GameIntro } from '@/components/game/GameIntro';
import { GoldenFrame } from '@/components/game/GoldenFrame';
import { Hud, type HudPop } from '@/components/game/Hud';
import { RunTrail } from '@/components/game/RunTrail';
import type { AnswerExtra } from '@/components/game/types';
import { Mo } from '@/components/Mo';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Screen } from '@/components/ui/Screen';
import { getGame, type GameDefinition } from '@/games/registry';
import { formatRate, rushDrainRate, rushMaxMs, rushRefillMs } from '@/games/rush';
import {
  answerEvents,
  applyAnswer,
  comboMultiplier,
  feedbackFor,
  finalizeSession,
  initialSession,
  isGolden,
  speedBonus,
  type SessionState,
} from '@/games/scoring';
import { MODE_DURATION_MS, type Difficulty, type GameMode } from '@/games/types';
import { useCompactLayout } from '@/hooks/useCompactLayout';
import { useGameClock } from '@/hooks/useGameClock';
import { answerFeedback, haptic, playSound, preloadGameSounds } from '@/lib/feedback';
import { goHome } from '@/lib/navigation';
import { abilitiesForLevel, hasActiveAbilities } from '@/progression/abilities';
import { levelFromXp } from '@/progression/levels';
import { noOutcome } from '@/progression/profile';
import { useGuide } from '@/store/guide';
import { useProgress } from '@/store/progress';
import { useLastSession } from '@/store/session';
import { useSettings } from '@/store/settings';
import { useWorkoutRun } from '@/store/workouts';
import { useWorld } from '@/store/world';
import { colors, palette, spacing } from '@/theme/tokens';
import { withResearch } from '@/world/lab';

// Every game plays Rush (the refilling clock). Old 30s/60s and Practice links fall back to Rush.
const DIFFICULTIES: Difficulty[] = ['easy', 'medium', 'hard'];

type Phase = 'intro' | 'countdown' | 'playing';

export default function GameScreen() {
  const params = useLocalSearchParams<{
    id: string;
    mode?: string;
    difficulty?: string;
    autostart?: string;
    workout?: string;
  }>();
  const defaultDifficulty = useSettings((s) => s.defaultDifficulty);
  const game = getGame(params.id ?? '');

  const mode: GameMode = 'rush';
  const [difficulty, setDifficulty] = useState<Difficulty>(
    DIFFICULTIES.includes(params.difficulty as Difficulty) ? (params.difficulty as Difficulty) : defaultDifficulty,
  );
  const [phase, setPhase] = useState<Phase>(params.autostart === '1' ? 'countdown' : 'intro');

  // Starting any other game ends a "My workout" that was left part-way.
  const inWorkout = params.workout === '1';
  useEffect(() => {
    if (!inWorkout) useWorkoutRun.getState().stop();
  }, [inWorkout]);

  if (!game) {
    return (
      <Screen contentStyle={{ alignItems: 'center', justifyContent: 'center', flex: 1 }}>
        <Mo mood="curious" size={140} />
        <AppText variant="heading" center>
          {"Hmm, Mo can't find that game."}
        </AppText>
        <Button label="Back to home" onPress={() => router.replace('/home')} />
      </Screen>
    );
  }

  if (phase === 'intro') {
    return (
      <GameIntro
        game={game}
        mode={mode}
        difficulty={difficulty}
        onDifficultyChange={setDifficulty}
        onStart={() => setPhase('countdown')}
      />
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: palette[game.hue].soft }}>
      {phase === 'countdown' ? (
        <Countdown hue={game.hue} onDone={() => setPhase('playing')} />
      ) : (
        <PlayRound game={game} mode={mode} difficulty={difficulty} />
      )}
    </View>
  );
}

function PlayRound({ game, mode, difficulty }: { game: GameDefinition; mode: GameMode; difficulty: Difficulty }) {
  const rush = mode === 'rush';
  // Level-reward abilities with the Lab's research, fixed for the whole round (levels only change once it's saved).
  const [kit] = useState(() =>
    withResearch(abilitiesForLevel(levelFromXp(useProgress.getState().xp).level), useWorld.getState().research),
  );
  const baseDuration = MODE_DURATION_MS[mode];
  const durationMs = rush && baseDuration !== null ? baseDuration + kit.headStartMs : baseDuration;
  const colorHelper = useSettings((s) => s.colorHelper);
  const recordSession = useProgress((s) => s.recordSession);
  const setLast = useLastSession((s) => s.setLast);

  // The score to beat stays put for the whole round.
  const [best] = useState(() => useProgress.getState().stats[game.id]?.bestScore.rush ?? 0);

  const [session, setSession] = useState<SessionState>(initialSession);
  const sessionRef = useRef(session);
  const [feedback, setFeedback] = useState<FeedbackState | null>(null);
  const [scorePop, setScorePop] = useState<HudPop | null>(null);
  const [timePop, setTimePop] = useState<HudPop | null>(null);
  const [paused, setPaused] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const finished = useRef(false);
  // A new player's very first round: the clock waits for the first answer, so there is time to look around.
  const [waiting, setWaiting] = useState(
    () => useGuide.getState().step === 'play' && useProgress.getState().totalGames === 0,
  );
  const waitingRef = useRef(waiting);
  const lastTickSecond = useRef<number | null>(null);

  // Abilities: uses spent this round, and which timed effects are running.
  const [used, setUsed] = useState({ boost: 0, shield: 0, freeze: 0, calm: 0 });
  const usedRef = useRef(used);
  const [freezing, setFreezing] = useState(false);
  const [calming, setCalming] = useState(false);
  const calmingRef = useRef(false);
  const abilityTimers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const menuOpenRef = useRef(false);
  useEffect(() => {
    menuOpenRef.current = paused || leaving;
  });
  useEffect(() => () => abilityTimers.current.forEach(clearTimeout), []);

  const finishRef = useRef<() => void>(() => {});
  const clock = useGameClock(
    durationMs,
    () => finishRef.current(),
    () => setPaused(true),
  );

  const finish = useCallback(() => {
    if (finished.current) return;
    finished.current = true;
    const elapsed = clock.stop();
    const result = finalizeSession(sessionRef.current, {
      gameId: game.id,
      mode,
      difficulty,
      durationMs: elapsed,
      finishedAt: Date.now(),
    });
    // Rounds with no answers aren't saved, so they never affect records or streaks.
    const outcome = result.attempts > 0 ? recordSession(result) : noOutcome(useProgress.getState().xp);
    setLast(result, outcome);
    playSound('complete');
    haptic('celebrate');
    router.replace('/results');
  }, [clock, game.id, mode, difficulty, recordSession, setLast]);

  useEffect(() => {
    finishRef.current = finish;
  });

  // Start the clock once the play area is on screen.
  useEffect(() => {
    preloadGameSounds([game.id]);
    if (!waitingRef.current) clock.start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Gentle ticks for the last 5 seconds.
  useEffect(() => {
    if (clock.remaining === null || !clock.running) return;
    const s = Math.ceil(clock.remaining / 1000);
    if (s <= 5 && s > 0 && lastTickSecond.current !== s) {
      lastTickSecond.current = s;
      playSound(s === 1 ? 'tickLast' : 'tick');
    }
  }, [clock.remaining, clock.running]);

  const openLeave = useCallback(() => {
    if (finished.current) return;
    clock.pause();
    setLeaving(true);
  }, [clock]);

  // Android back button asks before leaving instead of dropping the round.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      openLeave();
      return true;
    });
    return () => sub.remove();
  }, [openLeave]);

  const { addTime, setRate, start } = clock;
  const onAnswer = useCallback(
    (correct: boolean, extra?: AnswerExtra) => {
      if (finished.current) return;
      if (waitingRef.current) {
        waitingRef.current = false;
        setWaiting(false);
        start();
      }
      const prev = sessionRef.current;
      const quick = correct ? speedBonus(extra?.answerMs) : 0;
      const golden = isGolden(prev.attempts);
      let next = applyAnswer(prev, { correct, difficulty, ...extra, bonus: (extra?.bonus ?? 0) + quick, golden });
      // Streak Shield: a miss keeps a streak of 2+ alive while shields last.
      const shielded = rush && !correct && prev.streak >= 2 && usedRef.current.shield < kit.shieldCharges;
      if (shielded) {
        next = { ...next, streak: prev.streak };
        usedRef.current = { ...usedRef.current, shield: usedRef.current.shield + 1 };
        setUsed(usedRef.current);
      }
      // Streak bonus time is for the fixed-length rounds; Rush refills on every right answer instead.
      const events = answerEvents(prev, next, mode === 'timed30' || mode === 'timed60');
      if (rush && correct) {
        const refill = rushRefillMs(game.id, {
          sequenceLength: extra?.sequenceLength,
          taps: extra?.taps,
          correctSoFar: prev.correct,
          difficulty,
          floor: kit.refillFloor,
        });
        const added = addTime(refill, rushMaxMs(difficulty));
        if (added > 0) setTimePop({ id: next.attempts, text: `+${Number((added / 1000).toFixed(1))}s` });
      }
      const newRate = rush ? rushDrainRate(next.correct) : 1;
      const speedUp = rush && newRate > rushDrainRate(prev.correct);
      // Calm Clock holds normal speed; the new speed applies when it ends.
      if (speedUp && !calmingRef.current) setRate(newRate);
      if (events.timeBonusMs) {
        next = { ...next, bonusTimeMs: next.bonusTimeMs + events.timeBonusMs };
        addTime(events.timeBonusMs);
        setTimePop({ id: next.attempts, text: `+${events.timeBonusMs / 1000}s` });
      }
      sessionRef.current = next;
      setSession(next);
      answerFeedback(correct, next.streak);
      if (events.gained > 0) setScorePop({ id: next.attempts, text: `+${events.gained}` });

      // One message per answer: the biggest moment wins.
      const id = next.attempts;
      let special: 'combo' | 'levelUp' | 'timeBonus' | null = null;
      if (shielded) {
        setFeedback({ id, tone: 'power', text: 'Streak saved!' });
      } else if (best > 0 && prev.score < best && next.score >= best) {
        special = 'levelUp';
        setFeedback({ id, tone: 'level', text: 'New best score!' });
      } else if (events.comboUp) {
        special = 'combo';
        setFeedback({ id, tone: 'combo', text: `Combo ×${events.comboUp}!` });
      } else if (events.stageUp) {
        special = 'levelUp';
        setFeedback({
          id,
          tone: 'level',
          text: rush ? `Level ${events.stageUp} — faster!` : `Level ${events.stageUp} — trickier!`,
        });
      } else if (speedUp) {
        // Past level 5, Rush keeps speeding up — say so.
        special = 'levelUp';
        setFeedback({ id, tone: 'level', text: `Faster! ${formatRate(newRate)}` });
      } else if (golden && correct) {
        special = 'timeBonus';
        setFeedback({ id, tone: 'golden', text: `Golden! +${events.gained}` });
      } else if (events.timeBonusMs) {
        special = 'timeBonus';
        setFeedback({ id, tone: 'time', text: `+${events.timeBonusMs / 1000} seconds!` });
      } else if (quick >= 5) {
        setFeedback({ id, tone: 'quick', text: `Lightning! +${quick}` });
      } else {
        setFeedback({ id, tone: correct ? 'correct' : 'gentle', text: feedbackFor(correct, next.streak, Math.random) });
      }
      if (special) {
        const sound = special;
        setTimeout(() => playSound(sound), 140);
        haptic('celebrate');
      }
    },
    [difficulty, mode, rush, game.id, addTime, setRate, start, kit, best],
  );

  // Clear the feedback word after a moment.
  useEffect(() => {
    if (!feedback) return;
    const id = setTimeout(
      () => setFeedback(null),
      feedback.tone === 'correct' || feedback.tone === 'gentle' ? 900 : 1300,
    );
    return () => clearTimeout(id);
  }, [feedback]);

  const resume = () => {
    setLeaving(false);
    setPaused(false);
    if (!waitingRef.current) clock.start();
    // Opening a menu ends a Freeze early, so the clock never stays stopped by mistake.
    setFreezing(false);
  };

  const triggerAbility = (id: ActiveAbility) => {
    if (finished.current || menuOpenRef.current) return;
    const left =
      { boost: kit.boostCharges, freeze: kit.freezeCharges, calm: kit.calmCharges }[id] - usedRef.current[id];
    if (left <= 0) return;
    usedRef.current = { ...usedRef.current, [id]: usedRef.current[id] + 1 };
    setUsed(usedRef.current);
    playSound('timeBonus');
    haptic('celebrate');
    const fid = Date.now();
    if (id === 'boost') {
      const added = clock.addTime(kit.boostMs);
      setTimePop({ id: fid, text: `+${added / 1000}s` });
      setFeedback({ id: fid, tone: 'power', text: `Time Boost! +${kit.boostMs / 1000}s` });
    } else if (id === 'freeze') {
      clock.pause();
      setFreezing(true);
      setFeedback({ id: fid, tone: 'power', text: `Frozen for ${kit.freezeMs / 1000}s!` });
      abilityTimers.current.push(
        setTimeout(() => {
          setFreezing(false);
          if (!finished.current && !menuOpenRef.current) clock.start();
        }, kit.freezeMs),
      );
    } else {
      calmingRef.current = true;
      setCalming(true);
      setRate(1);
      setFeedback({ id: fid, tone: 'power', text: `Calm for ${kit.calmMs / 1000}s!` });
      abilityTimers.current.push(
        setTimeout(() => {
          calmingRef.current = false;
          setCalming(false);
          setRate(rushDrainRate(sessionRef.current.correct));
        }, kit.calmMs),
      );
    }
  };

  const abilitySlots: AbilitySlot[] = [];
  if (rush && hasActiveAbilities(kit)) {
    if (kit.boostCharges) abilitySlots.push({ id: 'boost', left: kit.boostCharges - used.boost });
    if (kit.freezeCharges) abilitySlots.push({ id: 'freeze', left: kit.freezeCharges - used.freeze, active: freezing });
    if (kit.calmCharges) abilitySlots.push({ id: 'calm', left: kit.calmCharges - used.calm, active: calming });
  }

  const Body = GAME_BODIES[game.id];
  const frozen = paused || leaving;
  const { short } = useCompactLayout();

  return (
    <View style={{ flex: 1 }}>
      <Screen background={palette[game.hue].soft} decorated={false} tight={short} contentStyle={styles.fill}>
        <Hud
          hue={game.hue}
          remainingMs={clock.remaining}
          durationMs={rush ? rushMaxMs(difficulty) : durationMs === null ? null : durationMs + session.bonusTimeMs}
          rate={rush ? clock.rate : 1}
          frozen={freezing}
          abilities={abilitySlots.length ? <AbilityBar slots={abilitySlots} onUse={triggerAbility} /> : undefined}
          elapsedMs={clock.elapsed}
          score={session.score}
          streak={session.streak}
          multiplier={comboMultiplier(session.streak)}
          scorePop={scorePop}
          timePop={timePop}
          onClose={openLeave}
        />
        <RunTrail
          score={session.score}
          best={best}
          right={session.correct}
          hue={game.hue}
          says={feedback}
          tip={waiting ? 'No rush! The clock waits for your first answer.' : undefined}
          short={short}
        />
        <GoldenFrame on={isGolden(session.attempts)}>
          <Body
            difficulty={difficulty}
            paused={frozen}
            correctSoFar={session.correct}
            colorHelper={colorHelper}
            hue={game.hue}
            onAnswer={onAnswer}
          />
        </GoldenFrame>
      </Screen>

      <ComboGlow multiplier={comboMultiplier(session.streak)} />

      {paused && !leaving ? (
        <View style={styles.pauseOverlay} accessibilityViewIsModal>
          <Mo mood="curious" size={130} />
          <AppText variant="title" center>
            Paused
          </AppText>
          <AppText center color={colors.textMuted}>
            Take your time — the clock is stopped.
          </AppText>
          <Button label="Keep playing" icon={Play} hue={game.hue} onPress={resume} />
        </View>
      ) : null}

      <Dialog
        visible={leaving}
        title="Leave this round?"
        message="This round won't be saved. You can always play again!"
        confirmLabel="Keep playing"
        onConfirm={resume}
        onDismiss={resume}
        cancelLabel="Leave round"
        onCancel={() => {
          finished.current = true;
          clock.stop();
          setLeaving(false);
          goHome();
        }}>
        <Mo mood="encouraging" size={96} animated={false} />
      </Dialog>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flexGrow: 1 },
  pauseOverlay: {
    ...StyleSheet.absoluteFill,
    padding: spacing.xl,
    backgroundColor: 'rgba(255,253,248,0.97)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    zIndex: 20,
  },
});
