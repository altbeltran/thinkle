import { Check, Clock, Gamepad2, Gauge, Hourglass, Share2, Swords, Trophy } from 'lucide-react-native';
import { Share, StyleSheet, View, useWindowDimensions } from 'react-native';

import { Student } from '@/components/Student';
import { RANK_LOOK, RankBadge } from '@/components/rank/RankBadge';
import { mmrText } from '@/components/rank/RankCard';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { DUEL_TIME_MS } from '@/duel/rules';
import { getGame } from '@/games/registry';
import { rankFor } from '@/match/mmr';
import { nameText } from '@/match/names';
import type { PlayerView, RoomView } from '@/match/protocol';
import { setReady } from '@/online/friendMatch';
import { colors, fonts, palette, radius, spacing } from '@/theme/tokens';

const LEVEL_LABEL = { easy: 'Easy', medium: 'Medium', hard: 'Hard' } as const;

/** In a room, waiting for the friend or for both to be ready. */
export function FriendLobby({ room, code }: { room: RoomView; code: string }) {
  const { you, friend } = room;
  const { width } = useWindowDimensions();
  const game = getGame(room.game)!;
  const share = () => {
    Share.share({
      message: `Play ${game.name} with me on Thinkle! Open “Play a friend” and enter ${code}`,
    }).catch(() => {});
  };
  const waiting = !friend
    ? 'Send the code to your friend. They join from “Play a friend” in their app.'
    : friend.awayMs !== null
      ? `${nameText(friend.name)} is away for a moment.`
      : you.ready
        ? `Waiting for ${nameText(friend.name)} to be ready…`
        : friend.ready
          ? `${nameText(friend.name)} is ready. Are you?`
          : 'The match starts when you’re both ready.';

  return (
    <>
      {friend ? (
        // The code has done its job, so it makes room for the two players.
        <AppText variant="label" center color={palette.mint.deep} style={{ fontFamily: fonts.black }}>
          {`Room ${code}`}
        </AppText>
      ) : (
        <Card hue="mint" tone="tint" style={styles.codeCard}>
          <AppText variant="label" color={palette.mint.deep} style={{ fontFamily: fonts.black }}>
            Room code
          </AppText>
          <AppText
            selectable
            style={[styles.code, width < 350 && styles.codeSmall]}
            accessibilityLabel={`Room code: ${code.split('-')[0]}, ${code.split('-')[1].split('').join(' ')}`}>
            {code}
          </AppText>
          <Button label="Send the code" icon={Share2} hue="mint" size="md" onPress={share} />
        </Card>
      )}

      <Faceoff room={room} them="Your friend" />

      <AppText variant="label" center color={colors.textMuted} accessibilityLiveRegion="polite">
        {waiting}
      </AppText>
      {friend ? (
        <Button
          label={you.ready ? 'Ready! Tap to wait' : 'I’m ready'}
          icon={you.ready ? Check : Swords}
          hue="mint"
          variant={you.ready ? 'soft' : 'primary'}
          onPress={() => setReady(!you.ready)}
          fullWidth
        />
      ) : null}
      <AppText variant="caption" center color={colors.textMuted}>
        You both get the same questions. Right answers pull the bar your way, and streaks pull harder.
      </AppText>
    </>
  );
}

/** A quick match has found someone. It starts by itself a moment later. */
export function QuickMeet({ room }: { room: RoomView }) {
  return (
    <>
      <AppText variant="title" center accessibilityLiveRegion="polite" style={{ paddingTop: spacing.lg }}>
        Player found!
      </AppText>
      <Faceoff room={room} them="Online now" />
      <AppText variant="label" center color={colors.textMuted}>
        Right answers pull the bar your way, and streaks pull harder. Get ready…
      </AppText>
    </>
  );
}

function Faceoff({ room, them }: { room: RoomView; them: string }) {
  return (
    <>
      <View style={styles.seats}>
        <Seat player={room.you} label="You" />
        <AppText color={palette.mint.deep} style={styles.vs}>
          VS
        </AppText>
        <Seat player={room.friend} label={them} />
      </View>
      <View style={styles.chips}>
        <Chip icon={Gamepad2} text={getGame(room.game)!.name} />
        <Chip icon={Clock} text={`${DUEL_TIME_MS / 1000}s`} />
        <Chip icon={Gauge} text={LEVEL_LABEL[room.difficulty]} />
        {room.friend ? (
          <Chip icon={Trophy} text={room.winWorth ? `Win for +${room.winWorth} MMR` : 'Just for fun'} />
        ) : null}
      </View>
    </>
  );
}

function Seat({ player, label }: { player: PlayerView | null; label: string }) {
  return (
    <View style={styles.seat}>
      {player ? (
        <View needsOffscreenAlphaCompositing style={player.awayMs !== null && { opacity: 0.45 }}>
          <Student mood={player.ready ? 'excited' : 'happy'} size={112} outfit={player.outfit} animated={false} />
        </View>
      ) : (
        <View style={styles.empty}>
          <Hourglass size={34} color={palette.mint.deep} />
        </View>
      )}
      <AppText variant="caption" color={colors.textMuted}>
        {label}
      </AppText>
      <AppText variant="label" center numberOfLines={2} style={{ fontFamily: fonts.black }}>
        {player ? nameText(player.name) : 'Not here yet'}
      </AppText>
      {player ? <SeatRank mmr={player.mmr} /> : null}
      <AppText variant="caption" color={palette.mint.deep} style={{ fontFamily: fonts.heavy }}>
        {player?.awayMs != null ? 'Away' : player?.ready ? '✓ Ready' : ' '}
      </AppText>
    </View>
  );
}

function SeatRank({ mmr }: { mmr: number }) {
  const rank = rankFor(mmr);
  return (
    <View style={styles.rank} accessible accessibilityLabel={`${rank.name}, ${mmrText(mmr)}`}>
      <RankBadge rank={rank.id} size={24} />
      <AppText variant="caption" color={RANK_LOOK[rank.id].deep} style={{ fontFamily: fonts.black }}>
        {mmrText(mmr)}
      </AppText>
    </View>
  );
}

function Chip({ icon: Icon, text }: { icon: typeof Clock; text: string }) {
  return (
    <View style={styles.chip}>
      <Icon size={15} color={palette.mint.deep} strokeWidth={2.5} />
      <AppText variant="caption" style={{ fontFamily: fonts.heavy }}>
        {text}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  codeCard: { alignItems: 'center', gap: spacing.xs },
  code: { fontFamily: fonts.black, fontSize: 40, lineHeight: 48, letterSpacing: 2, color: colors.text },
  codeSmall: { fontSize: 32, lineHeight: 40, letterSpacing: 1 },
  seats: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xs },
  seat: { flex: 1, alignItems: 'center' },
  empty: {
    width: 88,
    height: 88,
    margin: 8,
    borderRadius: 44,
    borderWidth: 3,
    borderStyle: 'dashed',
    borderColor: palette.mint.base,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rank: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
  vs: { fontFamily: fonts.black, fontSize: 24, lineHeight: 30 },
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
});
