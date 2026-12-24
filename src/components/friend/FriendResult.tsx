import { DoorOpen, RotateCcw, Zap } from 'lucide-react-native';
import { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';

import { AchievementMedal } from '@/components/AchievementBadge';
import { Student } from '@/components/Student';
import { MmrResult } from '@/components/rank/MmrResult';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Earned } from '@/components/world/Earned';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { DUEL_MAX_POWER } from '@/duel/rules';
import { getGame } from '@/games/registry';
import { haptic, playSound } from '@/lib/feedback';
import { nameText } from '@/match/names';
import type { MatchResult, RoomView, SideView } from '@/match/protocol';
import { findMatch, leaveRoom, setReady, useFriendMatch } from '@/online/friendMatch';
import { colors, fonts, palette, spacing } from '@/theme/tokens';

function headline({ result, reason }: MatchResult, friend: string): [title: string, body: string] {
  if (reason === 'left') return ['You win!', `${friend} had to go, so this one is yours.`];
  if (result === 'draw') return ['It’s a draw!', 'Perfectly matched. One more?'];
  if (result === 'win') {
    return reason === 'knockout'
      ? ['Knockout win!', `You emptied ${friend}’s bar!`]
      : ['You win!', `You had more power than ${friend} when time ran out.`];
  }
  return [`${friend} wins this time`, 'Good match! Every round makes you quicker.'];
}

export function FriendResult({ room, result }: { room: RoomView; result: MatchResult }) {
  const outcome = useFriendMatch((s) => s.outcome);
  const friendName = nameText(result.friendName);
  const [title, body] = headline(result, friendName);
  const quick = room.code === null;
  const won = result.result === 'win';
  const friendHere = room.friend !== null && room.friend.awayMs === null;

  const played = useRef(false);
  useEffect(() => {
    if (played.current) return;
    played.current = true;
    playSound(won ? 'fanfare' : 'complete');
    if (won) haptic('celebrate');
  }, [won]);

  return (
    <>
      <View style={styles.hero}>
        <View style={styles.faceoff}>
          <Student mood={won ? 'excited' : 'encouraging'} size={128} outfit={room.you.outfit} />
          <Student mood={won ? 'happy' : 'excited'} size={128} outfit={result.friendOutfit} animated={false} />
        </View>
        <AppText variant="title" center accessibilityLiveRegion="polite">
          {title}
        </AppText>
        <AppText center color={colors.textMuted}>
          {body}
        </AppText>
      </View>

      <MmrResult result={result} />

      <Card style={{ gap: spacing.sm }}>
        <View style={styles.between}>
          <AppText variant="label" color={colors.textMuted}>
            {getGame(room.game)!.name}
          </AppText>
          {outcome ? (
            <AppText variant="label" color={palette.lavender.deep} style={{ fontFamily: fonts.black }}>
              {`+${outcome.xpEarned} XP`}
            </AppText>
          ) : null}
        </View>
        <FinalBar name="You" side={result.you} power={result.power} hue="lavender" />
        <FinalBar name={friendName} side={result.friend} power={DUEL_MAX_POWER - result.power} hue="coral" />
        {outcome ? <Earned outcome={outcome} /> : null}
      </Card>

      {outcome?.unlocked.length ? (
        <Card hue="lavender" tone="tint" style={{ gap: spacing.sm }}>
          {outcome.unlocked.map((a) => (
            <View key={a.id} style={styles.badge}>
              <AchievementMedal def={a} unlocked size={44} />
              <AppText variant="label" style={{ flex: 1, fontFamily: fonts.heavy }}>
                {`New badge: ${a.title}`}
              </AppText>
            </View>
          ))}
        </Card>
      ) : null}

      <AppText variant="label" center color={colors.textMuted} accessibilityLiveRegion="polite">
        {!friendHere
          ? `${friendName} has left.${quick ? '' : ` The code ${room.code} still works if they want to come back.`}`
          : room.friend!.ready
            ? `${friendName} wants a rematch!`
            : room.you.ready
              ? `Asking ${friendName} for a rematch…`
              : ' '}
      </AppText>
      <Button
        label={room.you.ready ? 'Waiting…' : room.winWorth ? `Rematch for +${room.winWorth} MMR` : 'Rematch'}
        icon={RotateCcw}
        hue="mint"
        disabled={!friendHere || room.you.ready}
        onPress={() => setReady(true)}
        fullWidth
      />
      {quick ? (
        <Button
          label="Find someone new"
          icon={Zap}
          variant="secondary"
          size="md"
          onPress={() => findMatch(room.difficulty)}
          fullWidth
        />
      ) : (
        <Button label="Leave room" icon={DoorOpen} variant="secondary" size="md" onPress={leaveRoom} fullWidth />
      )}
    </>
  );
}

function FinalBar({
  name,
  side,
  power,
  hue,
}: {
  name: string;
  side: SideView;
  power: number;
  hue: 'lavender' | 'coral';
}) {
  return (
    <View style={{ gap: 4 }}>
      <View style={styles.between}>
        <AppText variant="label" style={{ fontFamily: fonts.black }}>
          {name}
        </AppText>
        <AppText variant="caption" color={palette[hue].deep} style={{ fontFamily: fonts.bold }}>
          {`${side.correct} of ${side.attempts} right · power ${power}/${DUEL_MAX_POWER}`}
        </AppText>
      </View>
      <ProgressBar value={power / DUEL_MAX_POWER} hue={hue} label={`${name} power: ${power} of ${DUEL_MAX_POWER}`} />
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center', gap: 6 },
  faceoff: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.md },
  badge: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 },
});
