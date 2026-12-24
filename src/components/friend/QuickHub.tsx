import { router } from 'expo-router';
import { Bot, Users, X, Zap } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Mo } from '@/components/Mo';
import { RankCard } from '@/components/rank/RankCard';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Segmented } from '@/components/ui/Segmented';
import type { Difficulty } from '@/games/types';
import { findMatch, leaveRoom, useFriendMatch, type Search } from '@/online/friendMatch';
import { useSettings } from '@/store/settings';
import { colors, fonts, palette, spacing } from '@/theme/tokens';
import { LEVELS, NameCard, Problem, PROBLEMS, TurnOffOnline } from './FriendHub';

/** Offer a bot after this long. The search carries on meanwhile. */
const OFFER_BOT_MS = 15_000;

/** Pick a level, then wait for whoever turns up. */
export function QuickHub() {
  const online = useFriendMatch((s) => s.status === 'online');
  const search = useFriendMatch((s) => s.search);
  const [difficulty, setDifficulty] = useState<Difficulty>(useSettings.getState().defaultDifficulty);
  const [problem, setProblem] = useState<string | null>(null);

  if (search) return <Searching key={search.since} search={search} />;

  const find = async () => {
    setProblem(null);
    const error = await findMatch(difficulty);
    if (error) setProblem(PROBLEMS[error]);
  };
  return (
    <>
      <RankCard />
      <Card style={{ gap: spacing.sm }}>
        <AppText variant="heading">Play someone new</AppText>
        <AppText variant="label" color={colors.textMuted}>
          Mo finds a real person near your MMR and picks the game. Every win moves you up.
        </AppText>
        <Segmented label="Level" options={LEVELS} value={difficulty} onChange={setDifficulty} hue="mint" />
        <Button label="Find a player" icon={Zap} hue="mint" disabled={!online} onPress={find} fullWidth />
        <Problem text={problem} />
      </Card>
      <NameCard caption="Other players see you as" />
      <Button
        label="Play a friend instead"
        icon={Users}
        variant="ghost"
        size="md"
        onPress={() => router.replace('/friend')}
      />
      <TurnOffOnline />
    </>
  );
}

function Searching({ search }: { search: Search }) {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const id = setTimeout(() => setSlow(true), Math.max(0, search.since + OFFER_BOT_MS - Date.now()));
    return () => clearTimeout(id);
  }, [search.since]);

  return (
    <>
      <View style={styles.hero}>
        <Mo mood="curious" size={132} />
        <AppText variant="title" center accessibilityLiveRegion="polite">
          Looking for a player…
        </AppText>
        <AppText center color={colors.textMuted}>
          {search.again
            ? 'They had to go, so Mo is finding someone else.'
            : 'The match starts by itself when someone joins.'}
        </AppText>
      </View>
      {slow ? (
        <Card hue="mint" tone="tint" style={{ gap: spacing.sm }}>
          <AppText variant="label" style={{ fontFamily: fonts.black }} accessibilityLiveRegion="polite">
            Nobody is free right now
          </AppText>
          <AppText variant="label" color={palette.mint.deep}>
            Mo is still looking. You can wait, or duel one of our bots for fun. Bots don’t change your MMR.
          </AppText>
          <Button
            label="Duel a bot"
            icon={Bot}
            hue="mint"
            size="md"
            onPress={() => {
              leaveRoom();
              router.replace('/rivals');
            }}
          />
        </Card>
      ) : null}
      <Button label="Stop looking" icon={X} variant="secondary" size="md" onPress={leaveRoom} fullWidth />
    </>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center', gap: spacing.xs, paddingVertical: spacing.md },
});
