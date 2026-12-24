import { router, useLocalSearchParams } from 'expo-router';
import { Crown, Play, Shield, Wind } from 'lucide-react-native';
import { useCallback, useEffect, useRef, useState } from 'react';
import { BackHandler, StyleSheet, useWindowDimensions, View } from 'react-native';

import { GAME_BODIES } from '@/components/game/bodies';
import { ComboGlow } from '@/components/game/ComboGlow';
import { Countdown } from '@/components/game/Countdown';
import { FeedbackToast, type FeedbackState } from '@/components/game/FeedbackToast';
import { FloatAway, Hud, type HudPop } from '@/components/game/Hud';
import type { AnswerExtra } from '@/components/game/types';
import { Mo } from '@/components/Mo';
import { PlusGate } from '@/components/plus/PlusGate';
import { Monster } from '@/components/story/Monster';
import { StoryScene } from '@/components/story/StoryScene';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Screen } from '@/components/ui/Screen';
import { getGame } from '@/games/registry';
import type { GameId } from '@/games/types';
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
import { canEnterLand } from '@/plus/access';
import { noOutcome } from '@/progression/profile';
import { ATTACK_EVERY_MS, ATTACK_MIN_LEFT_MS, attackMs, winBackMs } from '@/story/attacks';
import { getMonster, type MonsterDef } from '@/monsters/catalog';
import { getChapter, getLevel, type Chapter, type StoryLevel } from '@/story/chapters';
import { hitFor, isUnlocked, phaseIndex, storyOutcome } from '@/story/rules';
import { useAccess } from '@/store/entitlements';
import { useProgress } from '@/store/progress';
import { useLastSession } from '@/store/session';
import { useSettings } from '@/store/settings';
import { useStory } from '@/store/story';
import { colors, fonts, palette, radius, spacing } from '@/theme/tokens';

type Phase = 'brief' | 'countdown' | 'playing';

function backToMap() {
  if (router.canGoBack()) router.back();
  else router.replace('/story');
}

export default function BattleScreen() {
  const params = useLocalSearchParams<{ level: string; autostart?: string }>();
  const level = getLevel(params.level ?? '');
  const chapter = level ? getChapter(level.chapterId) : undefined;
  const stars = useStory((s) => s.stars);
  const access = useAccess();
  const [phase, setPhase] = useState<Phase>(params.autostart === '1' ? 'countdown' : 'brief');

  if (level && chapter && !canEnterLand(access, chapter.id)) return <PlusGate what={chapter.land} backTo="/story" />;

  if (!level || !chapter || !isUnlocked(level.id, stars)) {
    return (
      <Screen contentStyle={{ alignItems: 'center', justifyContent: 'center', flex: 1 }}>
        <Mo mood="curious" size={140} />
        <AppText variant="heading" center>
          {level ? 'This level is still locked.' : "Hmm, Mo can't find that level."}
        </AppText>
        {level ? (
          <AppText center color={colors.textMuted}>
            Beat the level before it to open this one.
          </AppText>
        ) : null}
        <Button label="Back to the story map" onPress={() => router.replace('/story')} />
      </Screen>
    );
  }

  if (phase === 'brief') {
    return <Briefing level={level} chapter={chapter} onFight={() => setPhase('countdown')} />;
  }

  return (
    <View style={{ flex: 1, backgroundColor: palette[chapter.hue].soft }}>
      {phase === 'countdown' ? (
        <Countdown hue={chapter.hue} onDone={() => setPhase('playing')} />
      ) : (
        <BattleRound level={level} chapter={chapter} />
      )}
    </View>
  );
}

function Briefing({ level, chapter, onFight }: { level: StoryLevel; chapter: Chapter; onFight: () => void }) {
  const seenIntro = useStory((s) => s.seenIntro[chapter.id]);
  const markIntroSeen = useStory((s) => s.markIntroSeen);
  const best = useStory((s) => s.stars[level.id] ?? 0);
  // The land's opening story plays before its first level, once.
  const lines = level.number === 1 && !seenIntro ? [...chapter.intro, ...level.intro] : level.intro;
  return (
    <StoryScene
      level={level}
      chapter={chapter}
      monster={getMonster(level.monsterId)}
      lines={lines}
      games={level.games.map((id) => getGame(id)!.name)}
      bestStars={best}
      onClose={backToMap}
      onFight={() => {
        markIntroSeen(chapter.id);
        onFight();
      }}
    />
  );
}

function BattleRound({ level, chapter }: { level: StoryLevel; chapter: Chapter }) {
  const monster = getMonster(level.monsterId);
  const colorHelper = useSettings((s) => s.colorHelper);
  const recordSession = useProgress((s) => s.recordSession);
  const recordLevel = useStory((s) => s.recordLevel);
  const setLast = useLastSession((s) => s.setLast);

  const [session, setSession] = useState<SessionState>(initialSession);
  const sessionRef = useRef(session);
  const [damage, setDamage] = useState(0);
  const damageRef = useRef(0);
  const [hitKey, setHitKey] = useState(0);
  const [ouch, setOuch] = useState(false);
  const [hitPop, setHitPop] = useState<HudPop | null>(null);
  const [timePop, setTimePop] = useState<HudPop | null>(null);
  const [scorePop, setScorePop] = useState<HudPop | null>(null);
  const [feedback, setFeedback] = useState<FeedbackState | null>(null);
  const [paused, setPaused] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [ending, setEnding] = useState(false);
  const finished = useRef(false);
  const lastTickSecond = useRef<number | null>(null);
  // Fog attacks, timed on the battle clock so they wait while the game is paused.
  const [attacks, setAttacks] = useState(0);
  const attackCount = useRef(0);
  const [attackAt, setAttackAt] = useState(ATTACK_EVERY_MS[level.games[0]]);
  const attackAtRef = useRef(attackAt);
  const elapsedRef = useRef(0);

  const phase = phaseIndex(level, damage);
  const gameId = level.games[phase];
  const game = getGame(gameId)!;

  const finishRef = useRef<() => void>(() => {});
  const onTickRef = useRef<(elapsed: number) => void>(() => {});
  const clock = useGameClock(
    level.timeMs,
    () => finishRef.current(),
    () => setPaused(true),
    (elapsed) => onTickRef.current(elapsed),
  );

  const finish = useCallback(() => {
    if (finished.current) return;
    finished.current = true;
    const elapsed = clock.stop();
    const result = finalizeSession(sessionRef.current, {
      gameId: level.games[phaseIndex(level, damageRef.current)],
      mode: 'story',
      difficulty: level.difficulty,
      durationMs: elapsed,
      finishedAt: Date.now(),
    });
    const outcome = result.attempts > 0 ? recordSession(result) : noOutcome(useProgress.getState().xp);
    const story = storyOutcome(level, useStory.getState().stars, {
      damage: damageRef.current,
      remainingMs: clock.remaining ?? 0,
      elapsedMs: elapsed,
    });
    if (story.won) recordLevel(level.id, story.stars);
    setLast(result, outcome, { story });
    router.replace('/victory');
  }, [clock, level, recordSession, recordLevel, setLast]);

  const { pause, addTime, removeTime } = clock;
  const scheduleAttack = useCallback((game: GameId) => {
    attackAtRef.current = elapsedRef.current + ATTACK_EVERY_MS[game];
    setAttackAt(attackAtRef.current);
  }, []);

  const attack = () => {
    scheduleAttack(gameId);
    const id = -++attackCount.current; // negative, so it never clashes with an answer's id
    const taken = Math.round(removeTime(attackMs(level), ATTACK_MIN_LEFT_MS) / 1000);
    setAttacks(attackCount.current);
    if (taken > 0) {
      setTimePop({ id, text: `−${taken}s`, loss: true });
      setFeedback({ id, tone: 'attack', text: `Fog attack! −${taken}s` });
      playSound('gentle');
      haptic('gentle');
    } else {
      setFeedback({ id, tone: 'attack', text: 'Fog attack missed!' });
    }
  };

  useEffect(() => {
    finishRef.current = finish;
    onTickRef.current = (elapsed) => {
      elapsedRef.current = elapsed;
      if (!finished.current && damageRef.current < level.hp && elapsed >= attackAtRef.current) attack();
    };
  });

  useEffect(() => {
    preloadGameSounds(level.games);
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

  // The monster winces for a moment after each hit.
  useEffect(() => {
    if (!hitKey) return;
    const id = setTimeout(() => setOuch(false), 380);
    return () => clearTimeout(id);
  }, [hitKey]);

  // Once the fog is gone, let the last hit land before showing the victory screen.
  useEffect(() => {
    if (!ending) return;
    const id = setTimeout(() => finishRef.current(), 900);
    return () => clearTimeout(id);
  }, [ending]);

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

  const onAnswer = useCallback(
    (correct: boolean, extra?: AnswerExtra) => {
      if (finished.current || damageRef.current >= level.hp) return;
      const prev = sessionRef.current;
      const quick = correct ? speedBonus(extra?.answerMs) : 0;
      const next = applyAnswer(prev, {
        correct,
        difficulty: level.difficulty,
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

      const hit = hitFor(next.streak);
      const before = damageRef.current;
      const after = Math.min(level.hp, before + hit);
      damageRef.current = after;
      setDamage(after);
      setHitKey((k) => k + 1);
      setOuch(true);
      setHitPop({ id, text: hit > 1 ? `−${hit} ×${hit}!` : `−${hit}` });

      if (after >= level.hp) {
        pause();
        setEnding(true);
        setFeedback({
          id,
          tone: 'level',
          text: level.runsAway ? `${monster.name} got away!` : `${monster.name} is free!`,
        });
        playSound('levelUp');
        haptic('celebrate');
        return;
      }

      const oldPhase = phaseIndex(level, before);
      const wonBack = addTime(winBackMs(level.games[oldPhase], extra?.sequenceLength), level.timeMs);
      if (wonBack >= 100) setTimePop({ id, text: `+${Number((wonBack / 1000).toFixed(1))}s` });

      const newPhase = phaseIndex(level, after);
      if (newPhase > oldPhase) {
        scheduleAttack(level.games[newPhase]); // a full wait before the first attack in the new game
        const nextGame = getGame(level.games[newPhase])!;
        setFeedback({ id, tone: 'level', text: `${monster.name} switches to ${nextGame.name}!` });
        setTimeout(() => playSound('levelUp'), 140);
        haptic('celebrate');
      } else if (events.comboUp) {
        setFeedback({ id, tone: 'combo', text: `Combo! Hits ×${Math.min(events.comboUp, 3)}` });
        setTimeout(() => playSound('combo'), 140);
        haptic('celebrate');
      } else if (quick >= 5) {
        setFeedback({ id, tone: 'quick', text: `Lightning hit! +${quick}` });
      } else {
        setFeedback({ id, tone: 'correct', text: feedbackFor(true, next.streak, Math.random) });
      }
    },
    [level, monster.name, pause, addTime, scheduleAttack],
  );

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

  const Body = GAME_BODIES[gameId];
  const frozen = paused || leaving || ending;
  const { short } = useCompactLayout();

  return (
    <View style={{ flex: 1 }}>
      <Screen background={palette[chapter.hue].soft} decorated={false} tight={short} contentStyle={styles.fill}>
        <Hud
          hue={chapter.hue}
          remainingMs={clock.remaining}
          durationMs={level.timeMs}
          elapsedMs={clock.elapsed}
          score={session.score}
          streak={session.streak}
          multiplier={comboMultiplier(session.streak)}
          scorePop={scorePop}
          timePop={timePop}
          onClose={openLeave}
        />
        <BattleStrip
          level={level}
          monster={monster}
          damage={damage}
          hitKey={hitKey}
          hitPop={hitPop}
          attackKey={attacks}
          attackInMs={ending ? null : Math.max(0, attackAt - clock.elapsed)}
          mood={ending ? 'freed' : ouch ? 'hit' : 'muddled'}
          gameName={game.name}
          hue={chapter.hue}
        />
        <FeedbackToast feedback={feedback} mo />
        <Body
          key={gameId}
          difficulty={level.difficulty}
          paused={frozen}
          correctSoFar={session.correct}
          colorHelper={colorHelper}
          hue={game.hue}
          puzzle={level.puzzle}
          onAnswer={onAnswer}
        />
      </Screen>

      <ComboGlow multiplier={comboMultiplier(session.streak)} />

      {paused && !leaving ? (
        <View style={styles.overlay} accessibilityViewIsModal>
          <Monster monster={monster} size={120} />
          <AppText variant="title" center>
            Paused
          </AppText>
          <AppText center color={colors.textMuted}>
            {`${monster.name} is waiting. The clock is stopped.`}
          </AppText>
          <Button label="Keep fighting" icon={Play} hue={chapter.hue} onPress={resume} />
        </View>
      ) : null}

      <Dialog
        visible={leaving}
        title="Leave this battle?"
        message={`${monster.name} will wait for you. You can come back and try again any time!`}
        confirmLabel="Keep fighting"
        onConfirm={resume}
        onDismiss={resume}
        cancelLabel="Leave battle"
        onCancel={() => {
          finished.current = true;
          clock.stop();
          setLeaving(false);
          backToMap();
        }}>
        <Mo mood="encouraging" size={96} animated={false} />
      </Dialog>
    </View>
  );
}

function BattleStrip({
  level,
  monster,
  damage,
  hitKey,
  hitPop,
  attackKey,
  attackInMs,
  mood,
  gameName,
  hue,
}: {
  level: StoryLevel;
  monster: MonsterDef;
  damage: number;
  hitKey: number;
  hitPop: HudPop | null;
  attackKey: number;
  /** Time until the next fog attack; null once the monster is beaten. */
  attackInMs: number | null;
  mood: 'muddled' | 'hit' | 'freed';
  gameName: string;
  hue: Chapter['hue'];
}) {
  const BossIcon = level.boss === 'final' ? Crown : Shield;
  const left = Math.max(0, level.hp - damage);
  const phases = level.games.length;
  const phase = phaseIndex(level, damage);
  const attackIn = attackInMs === null ? null : Math.ceil(attackInMs / 1000);
  const attackSoon = attackIn !== null && attackIn <= 3;
  const narrow = useWindowDimensions().width < 350;
  return (
    <View style={[styles.strip, { borderColor: palette[hue].base }]}>
      <View>
        <Monster monster={monster} mood={mood} size={76} hitKey={hitKey} attackKey={attackKey} />
        {hitPop ? <FloatAway key={hitPop.id} text={hitPop.text} color={palette.coral.deep} /> : null}
      </View>
      <View style={{ flex: 1, gap: 4 }}>
        <View style={styles.stripTitle}>
          {level.boss ? <BossIcon size={16} color={palette[hue].deep} strokeWidth={2.6} /> : null}
          <AppText variant="label" numberOfLines={1} style={{ flex: 1, fontFamily: fonts.black }}>
            {monster.name}
          </AppText>
          <AppText variant="caption" color={colors.textMuted} style={{ fontFamily: fonts.bold }}>
            {`${left}/${level.hp}`}
          </AppText>
        </View>
        <ProgressBar
          value={left / level.hp}
          hue="coral"
          height={14}
          label={`${monster.name}'s fog: ${left} of ${level.hp} left`}
        />
        <View style={styles.stripTitle}>
          <AppText
            variant="caption"
            color={palette[hue].deep}
            numberOfLines={1}
            accessibilityLabel={phases > 1 ? `Phase ${phase + 1} of ${phases}, ${gameName}` : gameName}
            style={{ flex: 1, fontFamily: fonts.bold }}>
            {phases > 1 ? `Game ${phase + 1} of ${phases}` : gameName}
          </AppText>
          {attackIn !== null ? (
            <View
              style={[styles.attack, { backgroundColor: attackSoon ? palette.coral.deep : palette.coral.soft }]}
              accessible
              accessibilityLabel={`Fog attack in ${attackIn} seconds`}>
              <Wind size={13} color={attackSoon ? '#FFFFFF' : palette.coral.deep} strokeWidth={2.8} />
              <AppText
                variant="caption"
                color={attackSoon ? '#FFFFFF' : palette.coral.deep}
                style={{ fontFamily: fonts.black }}>
                {narrow ? `${attackIn}s` : `Attack in ${attackIn}`}
              </AppText>
            </View>
          ) : null}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flexGrow: 1 },
  strip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 2,
    paddingHorizontal: spacing.md,
    paddingVertical: 4,
  },
  stripTitle: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  attack: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    borderRadius: radius.pill,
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
