import { Map, Play } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { Mo } from '@/components/Mo';
import type { Mood } from '@/components/student/art';
import { Button } from '@/components/ui/Button';
import { TalkBox } from '@/components/ui/TalkBox';
import { FRIENDS_TEXT, MEET } from '@/guide/guide';
import { spacing } from '@/theme/tokens';

const MOODS: Record<(typeof MEET)[number]['look'], Mood> = { castle: 'happy', fog: 'curious', home: 'excited' };

/** Mo shows a new player around the village. The map looks at what each line is about. */
export function MeetVillage({
  onLook,
  onDone,
  onSkip,
}: {
  onLook: (look: (typeof MEET)[number]['look']) => void;
  onDone: () => void;
  onSkip: () => void;
}) {
  const [index, setIndex] = useState(0);
  const line = MEET[index];
  const last = index === MEET.length - 1;
  useEffect(() => {
    onLook(line.look);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [line.look]);
  return (
    <View style={styles.all}>
      <MoOnTop mood={MOODS[line.look]} cheerKey={index} />
      <TalkBox who="Mo" text={line.text} index={index} count={MEET.length}>
        <View style={styles.row}>
          <Button label="Skip" variant="ghost" size="md" accessibilityHint="Look around on your own" onPress={onSkip} />
          <Button
            label={last ? 'Let’s play!' : 'Next'}
            icon={last ? Play : undefined}
            size="md"
            onPress={() => (last ? onDone() : setIndex(index + 1))}
            style={{ flex: 1 }}
          />
        </View>
      </TalkBox>
    </View>
  );
}

/** The castle has grown for the first time: what the adventure is about, and where it goes on. */
export function FreeFriends({ onStory, onLater }: { onStory: () => void; onLater: () => void }) {
  const { width } = useWindowDimensions();
  return (
    <View style={styles.all}>
      <MoOnTop mood="excited" cheerKey={1} />
      <TalkBox who="Mo" text={FRIENDS_TEXT}>
        <View style={styles.row}>
          <Button
            label="Later"
            variant="ghost"
            size="md"
            accessibilityHint="The story waits on the Monsters tab"
            onPress={onLater}
          />
          <Button
            label={width < 350 ? 'Start story' : 'Start the story'}
            icon={Map}
            size="md"
            onPress={onStory}
            style={{ flex: 1 }}
          />
        </View>
      </TalkBox>
    </View>
  );
}

function MoOnTop({ mood, cheerKey }: { mood: Mood; cheerKey: number }) {
  return (
    <View pointerEvents="none" style={styles.mo}>
      <Mo mood={mood} size={84} cheerKey={cheerKey} />
    </View>
  );
}

const styles = StyleSheet.create({
  all: { paddingTop: 58 },
  mo: { position: 'absolute', right: 14, top: 0, zIndex: 2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
});
