import { Redirect, router } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';
import { useCallback, useEffect, useState } from 'react';
import { BackHandler, Pressable, StyleSheet, View } from 'react-native';

import { Countdown } from '@/components/game/Countdown';
import { Mo } from '@/components/Mo';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Confetti } from '@/components/ui/Confetti';
import { Dialog } from '@/components/ui/Dialog';
import { Screen } from '@/components/ui/Screen';
import { MATCH_URL } from '@/online/config';
import { connect, disconnect, leaveRoom, reconnect, useFriendMatch, type ConnectionError } from '@/online/friendMatch';
import { useOnline } from '@/store/online';
import { useOutfit } from '@/store/wardrobe';
import { colors, palette, spacing } from '@/theme/tokens';
import { FriendHub } from './FriendHub';
import { FriendLobby, QuickMeet } from './FriendLobby';
import { FriendResult } from './FriendResult';
import { FriendRound } from './FriendRound';
import { QuickHub } from './QuickHub';
import { TurnOnOnline } from './TurnOnOnline';

const ERRORS: Record<ConnectionError, string> = {
  unreachable: 'Can’t reach the match server. Check your internet. Everything else in Thinkle works without it.',
  update: 'Your app needs an update before it can play online.',
  busy: 'The match server is full right now. Please try again in a few minutes.',
  bad: 'The match server didn’t understand this app. Please try again.',
  elsewhere: 'The match server closed this connection. If you opened Thinkle somewhere else, carry on there.',
};

const noop = () => {};

/** Everything about playing people online, by room code or by quick match. The server decides which part shows. */
export function OnlineScreen({ quick = false, code }: { quick?: boolean; code?: string }) {
  const enabled = useOnline((s) => s.name !== null);
  const outfit = useOutfit();
  const { status, error, room, play, search } = useFriendMatch();
  const [asking, setAsking] = useState(false);

  // Connect only here, only once online play is on, and only while this screen is open.
  useEffect(() => {
    if (!enabled) return;
    connect(outfit);
    return disconnect;
    // The outfit is fixed for the visit: it can't change while this screen is open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled]);

  const inMatch = room?.phase === 'countdown' || room?.phase === 'playing' || play !== null;
  const back = useCallback(() => {
    if (inMatch) setAsking(true);
    else if (room || search) leaveRoom();
    else if (router.canGoBack()) router.back();
    else router.replace('/rivals');
  }, [inMatch, room, search]);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      back();
      return true;
    });
    return () => sub.remove();
  }, [back]);

  if (!MATCH_URL) return <Redirect href="/rivals" />;

  if (room && inMatch) {
    return (
      <View style={{ flex: 1, backgroundColor: palette.mint.soft }}>
        {play?.started ? (
          <FriendRound room={room} play={play} onLeave={back} />
        ) : (
          <Countdown hue="mint" onDone={noop} />
        )}
        <Dialog
          visible={asking && room.phase !== 'result'}
          title="Leave this match?"
          message="The other player will win this one. The clock keeps running while you decide."
          confirmLabel="Keep playing"
          onConfirm={() => setAsking(false)}
          onDismiss={() => setAsking(false)}
          cancelLabel="Leave match"
          onCancel={() => {
            setAsking(false);
            leaveRoom();
          }}>
          <Mo mood="encouraging" size={96} animated={false} />
        </Dialog>
      </View>
    );
  }

  const result = room?.phase === 'result' ? room.result : null;
  const trouble = status === 'refused' || error ? ERRORS[error ?? 'unreachable'] : null;

  return (
    <View style={{ flex: 1 }}>
      <Screen background={room || search ? palette.mint.soft : undefined} contentStyle={{ gap: spacing.md }}>
        <View style={styles.top}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={room ? 'Leave room' : search ? 'Stop looking' : 'Back'}
            onPress={back}
            hitSlop={6}
            style={styles.round}>
            <ArrowLeft size={24} color={colors.text} strokeWidth={2.6} />
          </Pressable>
          <AppText variant="title" style={{ flex: 1 }}>
            {(room ? room.code === null : quick) ? 'Quick match' : 'Play a friend'}
          </AppText>
        </View>

        {enabled && trouble ? (
          <Card style={{ gap: spacing.sm }}>
            <AppText variant="label" accessibilityLiveRegion="polite">
              {trouble}
            </AppText>
            <Button label="Try again" variant="secondary" size="md" onPress={() => reconnect(outfit)} />
          </Card>
        ) : enabled && status !== 'online' ? (
          <AppText variant="label" center color={colors.textMuted} accessibilityLiveRegion="polite">
            {status === 'lost' ? 'Reconnecting…' : 'Connecting…'}
          </AppText>
        ) : null}

        {!enabled ? (
          <TurnOnOnline />
        ) : room && result ? (
          <FriendResult key={result.id} room={room} result={result} />
        ) : room?.code ? (
          <FriendLobby room={room} code={room.code} />
        ) : room ? (
          <QuickMeet room={room} />
        ) : quick ? (
          <QuickHub />
        ) : (
          <FriendHub code={code} />
        )}
      </Screen>
      {result?.result === 'win' ? <Confetti key={result.id} count={28} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  round: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
