import { router } from 'expo-router';
import { Dices, DoorOpen } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { GameArt } from '@/components/game/GameArt';
import { GameChip } from '@/components/game/GameChip';
import { StudentFace } from '@/components/Student';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Segmented } from '@/components/ui/Segmented';
import { getGame } from '@/games/registry';
import type { Difficulty } from '@/games/types';
import { COUNTED_PER_PAIR } from '@/match/mmr';
import { nameText } from '@/match/names';
import type { RoomError } from '@/match/protocol';
import { FRIEND_GAMES, type FriendGameId } from '@/match/questions';
import { parseRoomCode } from '@/match/roomCode';
import { createRoom, joinRoom, reconnect, useFriendMatch } from '@/online/friendMatch';
import { useOnline } from '@/store/online';
import { useOutfit } from '@/store/wardrobe';
import { colors, fonts, palette, radius, spacing } from '@/theme/tokens';

export const PROBLEMS: Record<RoomError | 'offline' | 'typo', string> = {
  typo: 'A code is a word and three numbers, like MANGO-428.',
  missing: 'No room has that code. Codes stop working after 10 quiet minutes, so ask for a new one.',
  full: 'That room already has two players.',
  busy: 'All rooms are taken right now. Please try again in a few minutes.',
  slow: 'That’s a lot of codes! Wait a minute, then try again.',
  bad: 'That didn’t work. Please try again.',
  offline: 'You’re not connected right now. Try again in a moment.',
};

export const LEVELS: { value: Difficulty; label: string }[] = [
  { value: 'easy', label: 'Easy' },
  { value: 'medium', label: 'Medium' },
  { value: 'hard', label: 'Hard' },
];

/** Not in a room yet: join one with a code, or make one. */
export function FriendHub({ code: linkedCode }: { code?: string }) {
  const online = useFriendMatch((s) => s.status === 'online');
  const roomGone = useFriendMatch((s) => s.roomGone);
  const [code, setCode] = useState(linkedCode ?? '');
  const [game, setGame] = useState<FriendGameId>('math-rush');
  const [difficulty, setDifficulty] = useState<Difficulty>('easy');
  const [problem, setProblem] = useState<{ where: 'join' | 'make'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const run = async (where: 'join' | 'make', ask: () => ReturnType<typeof joinRoom>) => {
    if (busy) return;
    setBusy(true);
    setProblem(null);
    const error = await ask();
    setBusy(false);
    if (error) setProblem({ where, text: PROBLEMS[error] });
  };

  const join = () => {
    const parsed = parseRoomCode(code);
    if (parsed) run('join', () => joinRoom(parsed));
    else setProblem({ where: 'join', text: PROBLEMS.typo });
  };

  return (
    <>
      <NameCard caption="Your friend sees you as" />

      {roomGone ? (
        <AppText variant="label" center color={palette.coral.deep} accessibilityLiveRegion="polite">
          That room has closed. Make a new one to keep playing.
        </AppText>
      ) : null}

      <Card style={{ gap: spacing.sm }}>
        <AppText variant="heading">Got a code?</AppText>
        <View style={styles.join}>
          <TextInput
            value={code}
            onChangeText={(t) => {
              setCode(t.toUpperCase());
              setProblem(null);
            }}
            onSubmitEditing={join}
            placeholder="MANGO-428"
            placeholderTextColor={colors.textMuted}
            accessibilityLabel="Room code"
            autoCapitalize="characters"
            autoComplete="off"
            autoCorrect={false}
            maxLength={12}
            returnKeyType="join"
            style={styles.input}
          />
          <Button label="Join" hue="mint" size="md" disabled={!online || busy} onPress={join} />
        </View>
        <Problem text={problem?.where === 'join' ? problem.text : null} />
      </Card>

      <Card style={{ gap: spacing.sm }}>
        <AppText variant="heading">Or make a room</AppText>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.games}
          accessibilityRole="radiogroup"
          accessibilityLabel="Game">
          {FRIEND_GAMES.map((id) => (
            <GameChip key={id} selected={game === id} label={getGame(id)!.name} onPress={() => setGame(id)}>
              <GameArt id={id} size={36} />
            </GameChip>
          ))}
        </ScrollView>
        <Segmented label="Level" options={LEVELS} value={difficulty} onChange={setDifficulty} hue="mint" />
        <Button
          label="Make a room"
          icon={DoorOpen}
          hue="mint"
          disabled={!online || busy}
          onPress={() => run('make', () => createRoom(game, difficulty))}
          fullWidth
        />
        <Problem text={problem?.where === 'make' ? problem.text : null} />
      </Card>
      <AppText variant="caption" center color={colors.textMuted}>
        {`Wins raise your MMR here too, in your first ${COUNTED_PER_PAIR} matches a day with the same friend.`}
      </AppText>

      <TurnOffOnline />
    </>
  );
}

/** Who the others will see, with a button for another made-up name. */
export function NameCard({ caption }: { caption: string }) {
  const outfit = useOutfit();
  const name = useOnline((s) => s.name)!;
  const newName = useOnline((s) => s.newName);
  const online = useFriendMatch((s) => s.status === 'online');
  return (
    <Card style={styles.me}>
      <StudentFace size={56} />
      <View style={{ flex: 1 }}>
        <AppText variant="caption" color={colors.textMuted}>
          {caption}
        </AppText>
        <AppText variant="subheading" style={{ fontFamily: fonts.black }}>
          {nameText(name)}
        </AppText>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Change name"
        accessibilityHint="Picks another made-up name"
        disabled={!online}
        onPress={() => {
          newName();
          reconnect(outfit);
        }}
        style={({ pressed }) => [styles.dice, (pressed || !online) && { opacity: 0.5 }]}>
        <Dices size={24} color={palette.lavender.deep} />
      </Pressable>
    </Card>
  );
}

export function TurnOffOnline() {
  const turnOff = useOnline((s) => s.turnOff);
  return (
    <Button
      label="Turn off online play"
      variant="ghost"
      size="md"
      onPress={() => {
        turnOff();
        if (router.canGoBack()) router.back();
        else router.replace('/rivals');
      }}
    />
  );
}

export function Problem({ text }: { text: string | null }) {
  if (!text) return null;
  return (
    <AppText variant="label" color={palette.coral.deep} accessibilityLiveRegion="polite">
      {text}
    </AppText>
  );
}

const styles = StyleSheet.create({
  me: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  dice: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  join: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  input: {
    flex: 1,
    minWidth: 0,
    minHeight: 52,
    borderRadius: radius.md,
    borderWidth: 2.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    color: colors.text,
    fontFamily: fonts.black,
    fontSize: 20,
    paddingHorizontal: spacing.sm,
  },
  games: { gap: spacing.xs, paddingRight: spacing.sm },
});
