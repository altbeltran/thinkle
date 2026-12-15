import { router, useLocalSearchParams } from 'expo-router';
import { Play } from 'lucide-react-native';
import { useCallback, useEffect, useRef, useState } from 'react';
import { BackHandler, StyleSheet, View } from 'react-native';

import { GAME_BODIES } from '@/components/game/bodies';
import { Countdown } from '@/components/game/Countdown';
import { FeedbackToast, type FeedbackState } from '@/components/game/FeedbackToast';
import { GameIntro } from '@/components/game/GameIntro';
import { Hud, type HudPop } from '@/components/game/Hud';
import type { AnswerExtra } from '@/components/game/types';
import { Mascot } from '@/components/Mascot';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Screen } from '@/components/ui/Screen';
import { getGame, type GameDefinition } from '@/games/registry';
import { RUSH_MAX_MS, formatRate, rushDrainRate, rushRefillMs } from '@/games/rush';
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
import { MODE_DURATION_MS, type Difficulty, type GameMode } from '@/games/types';
import { useCompactLayout } from '@/hooks/useCompactLayout';
import { useGameClock } from '@/hooks/useGameClock';
import { answerFeedback, haptic, playSound, preloadGameSounds } from '@/lib/feedback';
import { goHome } from '@/lib/navigation';
import { noOutcome } from '@/progression/profile';
import { useProgress } from '@/store/progress';
import { useLastSession } from '@/store/session';
import { useSettings } from '@/store/settings';
import { colors, palette, spacing } from '@/theme/tokens';

const MODES: GameMode[] = ['timed30', 'timed60', 'rush', 'practice'];
const DIFFICULTIES: Difficulty[] = ['easy', 'medium', 'hard'];

type Phase = 'intro' | 'countdown' | 'playing';

export default function GameScreen() {
  const params = useLocalSearchParams<{ id: string; mode?: string; difficulty?: string; autostart?: string }>();
  const defaultMode = useSettings((s) => s.defaultMode);
  const defaultDifficulty = useSettings((s) => s.defaultDifficulty);
  const game = getGame(params.id ?? '');

  const [mode, setMode] = useState<GameMode>(
    MODES.includes(params.mode as GameMode) ? (params.mode as GameMode) : defaultMode,
  );
  const [difficulty, setDifficulty] = useState<Difficulty>(
    DIFFICULTIES.includes(params.difficulty as Difficulty) ? (params.difficulty as Difficulty) : defaultDifficulty,
  );
  const [phase, setPhase] = useState<Phase>(params.autostart === '1' ? 'countdown' : 'intro');

  if (!game) {
    return (
      <Screen contentStyle={{ alignItems: 'center', justifyContent: 'center', flex: 1 }}>
        <Mascot mood="curious" />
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
        onModeChange={setMode}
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
  const durationMs = MODE_DURATION_MS[mode];
  const practice = mode === 'practice';
  const rush = mode === 'rush';
  const colorHelper = useSettings((s) => s.colorHelper);
  const recordSession = useProgress((s) => s.recordSession);
  const setLast = useLastSession((s) => s.setLast);

  const [session, setSession] = useState<SessionState>(initialSession);
  const sessionRef = useRef(session);
  const [feedback, setFeedback] = useState<FeedbackState | null>(null);
  const [scorePop, setScorePop] = useState<HudPop | null>(null);
  const [timePop, setTimePop] = useState<HudPop | null>(null);
  const [paused, setPaused] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const finished = useRef(false);
  const lastTickSecond = useRef<number | null>(null);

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
    preloadGameSounds();
    clock.start();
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

  const { addTime, setRate } = clock;
  const onAnswer = useCallback(
    (correct: boolean, extra?: AnswerExtra) => {
      if (finished.current) return;
      const prev = sessionRef.current;
      const quick = correct ? speedBonus(extra?.answerMs) : 0;
      let next = applyAnswer(prev, { correct, difficulty, ...extra, bonus: (extra?.bonus ?? 0) + quick });
      // Streak bonus time is for the fixed-length rounds; Rush refills on every right answer instead.
      const events = answerEvents(prev, next, mode === 'timed30' || mode === 'timed60');
      if (rush && correct) {
        const added = addTime(rushRefillMs(game.id, extra?.sequenceLength), RUSH_MAX_MS);
        if (added > 0) setTimePop({ id: next.attempts, text: `+${Number((added / 1000).toFixed(1))}s` });
      }
      const newRate = rush ? rushDrainRate(next.correct) : 1;
      const speedUp = rush && newRate > rushDrainRate(prev.correct);
      if (speedUp) setRate(newRate);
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
      if (events.comboUp) {
        special = 'combo';
        setFeedback({ id, tone: 'combo', text: `Combo ×${events.comboUp}!` });
      } else if (events.stageUp) {
        special = 'levelUp';
        setFeedback({
          id,
          tone: 'level',
          text: rush ? `Level ${events.stageUp} — faster clock!` : `Level ${events.stageUp} — trickier!`,
        });
      } else if (speedUp) {
        // Past level 5, Rush keeps speeding up — say so.
        special = 'levelUp';
        setFeedback({ id, tone: 'level', text: `Faster! Clock ${formatRate(newRate)}` });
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
    [difficulty, mode, rush, game.id, addTime, setRate],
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
    clock.start();
  };

  const Body = GAME_BODIES[game.id];
  const frozen = paused || leaving;
  const { short } = useCompactLayout();

  return (
    <View style={{ flex: 1 }}>
      <Screen background={palette[game.hue].soft} decorated={false} tight={short}>
        <Hud
          hue={game.hue}
          remainingMs={clock.remaining}
          durationMs={rush ? RUSH_MAX_MS : durationMs === null ? null : durationMs + session.bonusTimeMs}
          rate={rush ? clock.rate : 1}
          elapsedMs={clock.elapsed}
          score={session.score}
          streak={session.streak}
          multiplier={comboMultiplier(session.streak)}
          scorePop={scorePop}
          timePop={timePop}
          onClose={openLeave}
          onFinish={practice ? finish : undefined}
        />
        <FeedbackToast feedback={feedback} />
        <Body
          difficulty={difficulty}
          practice={practice}
          paused={frozen}
          correctSoFar={session.correct}
          colorHelper={colorHelper}
          hue={game.hue}
          onAnswer={onAnswer}
        />
      </Screen>

      {paused && !leaving ? (
        <View style={styles.pauseOverlay} accessibilityViewIsModal>
          <Mascot mood="curious" size={130} />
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
        message={
          practice
            ? "Leaving won't save this practice. Tip: tap Finish to see your results first."
            : "This round won't be saved. You can always play again!"
        }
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
        <Mascot mood="encouraging" size={96} animated={false} />
      </Dialog>
    </View>
  );
}

const styles = StyleSheet.create({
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
