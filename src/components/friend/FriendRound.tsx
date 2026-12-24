import { DoorOpen } from 'lucide-react-native';
import { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { PowerRow } from '@/components/duel/PowerRow';
import { GAME_BODIES } from '@/components/game/bodies';
import { ComboGlow } from '@/components/game/ComboGlow';
import { FeedbackToast, type FeedbackState } from '@/components/game/FeedbackToast';
import { Hud } from '@/components/game/Hud';
import { OnlineRounds, type ChoiceRounds, type OptionState } from '@/components/game/useChoiceRounds';
import { Mo } from '@/components/Mo';
import { StudentFace } from '@/components/Student';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { DUEL_MAX_POWER } from '@/duel/rules';
import { getGame } from '@/games/registry';
import { comboMultiplier, feedbackFor } from '@/games/scoring';
import { useCompactLayout } from '@/hooks/useCompactLayout';
import { answerFeedback, haptic, playSound, preloadGameSounds } from '@/lib/feedback';
import { nameText } from '@/match/names';
import type { RoomView } from '@/match/protocol';
import { toRound } from '@/match/questions';
import { pickAnswer, useFriendMatch, type Play } from '@/online/friendMatch';
import { useSettings } from '@/store/settings';
import { colors, palette, radius, spacing } from '@/theme/tokens';

const ignore = () => {};

/** Time left by the server's clock, refreshed a few times a second. */
function useTimeLeft(endsAt: number) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(id);
  }, []);
  return Math.max(0, endsAt - now);
}

/** Hands the server's questions to the ordinary game screens. */
function useServerRounds(room: RoomView, play: Play): ChoiceRounds<unknown> {
  const { index, picked, verdict } = play;
  const question = play.questions[index];
  const reveal = verdict?.reveal ?? null;
  return useMemo(() => {
    const round = toRound(question, reveal);
    return {
      round,
      roundKey: index,
      picked,
      answer: pickAnswer,
      stateOf: (id): OptionState => {
        if (!reveal) return id === picked ? 'picked' : 'idle';
        if (id === picked) return id === reveal.correctId ? 'correct' : 'wrong';
        return id === reveal.correctId ? 'reveal' : 'dimmed';
      },
      answered: reveal !== null,
      wasCorrect: reveal !== null && picked === reveal.correctId,
    };
  }, [question, reveal, picked, index]);
}

/** The match itself. The room, the clock, every question and every point come from the server. */
export function FriendRound({ room, play, onLeave }: { room: RoomView; play: Play; onLeave: () => void }) {
  const colorHelper = useSettings((s) => s.colorHelper);
  const connected = useFriendMatch((s) => s.status === 'online');
  const unreachable = useFriendMatch((s) => s.error !== null);
  const game = getGame(room.game)!;
  const friend = room.friend;
  const friendName = friend ? nameText(friend.name) : 'The other player';
  const { verdict, friendMove, power, you } = play;
  const remaining = useTimeLeft(play.endsAt);
  const rounds = useServerRounds(room, play);
  const { short } = useCompactLayout();
  const over = room.phase === 'result';
  const frozen = !connected || over || remaining === 0;

  useEffect(() => preloadGameSounds([room.game]), [room.game]);

  // Sounds for each verdict. The answer number is new each time, so nothing plays twice.
  const heard = useRef(-1);
  useEffect(() => {
    if (!verdict || heard.current === verdict.index) return;
    heard.current = verdict.index;
    answerFeedback(verdict.correct, verdict.you.streak);
    if (!verdict.comboUp) return;
    haptic('celebrate');
    const id = setTimeout(() => playSound('combo'), 140);
    return () => clearTimeout(id);
  }, [verdict]);

  const seconds = Math.ceil(remaining / 1000);
  useEffect(() => {
    if (seconds <= 5 && seconds > 0) playSound(seconds === 1 ? 'tickLast' : 'tick');
  }, [seconds]);

  const feedback = useMemo((): FeedbackState | null => {
    if (!verdict) return null;
    const id = verdict.you.attempts;
    if (!verdict.correct) return { id, tone: 'gentle', text: feedbackFor(false, 0, Math.random) };
    if (verdict.power === DUEL_MAX_POWER) return { id, tone: 'level', text: 'Knockout!' };
    if (verdict.comboUp) return { id, tone: 'combo', text: `Combo! Hits ×${Math.min(verdict.comboUp, 3)}` };
    return { id, tone: 'correct', text: feedbackFor(true, verdict.you.streak, Math.random) };
  }, [verdict]);

  const hit = verdict?.correct ? { id: verdict.index, text: `+${verdict.hit}` } : null;
  const friendHit = friendMove?.correct ? { id: friendMove.id, text: `+${friendMove.hit}` } : null;
  const friendNote =
    friend && friend.awayMs !== null
      ? { id: -1, text: 'Lost connection…', good: false }
      : friendMove && {
          id: friendMove.id,
          text: friendMove.correct ? (friendMove.hit > 1 ? 'Combo!' : 'Got one!') : 'Missed!',
          good: friendMove.correct,
        };

  const Body = GAME_BODIES[room.game];

  return (
    <View style={{ flex: 1 }}>
      <Screen background={palette.mint.soft} decorated={false} tight={short} contentStyle={styles.fill}>
        <Hud
          hue="mint"
          remainingMs={remaining}
          durationMs={play.durationMs}
          elapsedMs={play.durationMs - remaining}
          score={you.score}
          streak={you.streak}
          multiplier={comboMultiplier(you.streak)}
          scorePop={verdict && verdict.gained > 0 ? { id: verdict.index, text: `+${verdict.gained}` } : null}
          timePop={null}
          onClose={onLeave}
        />
        <View style={styles.bars}>
          <PowerRow
            avatar={<StudentFace size={40} outfit={room.you.outfit} cheerKey={hit ? hit.id + 1 : 0} />}
            name="You"
            power={power}
            hue="lavender"
            pop={hit}
            note={null}
            // Small phones have no room for a row of its own.
            says={short ? feedback : null}
          />
          <PowerRow
            avatar={<StudentFace size={40} outfit={friend?.outfit} cheerKey={friendHit?.id} />}
            name={friendName}
            power={DUEL_MAX_POWER - power}
            hue="coral"
            pop={friendHit}
            note={friendNote}
          />
        </View>
        {short ? null : <FeedbackToast feedback={feedback} />}
        <OnlineRounds value={rounds}>
          <Body
            key={play.id}
            difficulty={room.difficulty}
            paused={frozen}
            correctSoFar={you.correct}
            colorHelper={colorHelper}
            hue={game.hue}
            onAnswer={ignore}
          />
        </OnlineRounds>
      </Screen>

      <ComboGlow multiplier={comboMultiplier(you.streak)} />

      {connected ? null : (
        <View style={styles.overlay} accessibilityViewIsModal accessibilityLiveRegion="assertive">
          <Mo mood="curious" size={110} />
          <AppText variant="title" center>
            Reconnecting…
          </AppText>
          <AppText center color={colors.textMuted}>
            {unreachable
              ? 'We can’t reach the match server, so this match may be over. We’ll keep trying.'
              : 'Your place is kept for 15 seconds. The clock is still running.'}
          </AppText>
          <Button label="Leave match" icon={DoorOpen} variant="secondary" size="md" onPress={onLeave} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flexGrow: 1 },
  bars: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: palette.mint.base,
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
