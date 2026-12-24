import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { Mood } from '@/components/student/art';
import { Student } from '@/components/Student';
import { AppText } from '@/components/ui/AppText';
import { PopIn } from '@/components/ui/PopIn';
import { tapFeedback } from '@/lib/feedback';
import { colors, palette, radius } from '@/theme/tokens';
import { STUDENT_SPOT } from '@/world/map';

/** What Mo says when you tap the two of them. Light, silly, and never about scores. */
const LINES: { text: string; mood: Mood }[] = [
  { text: 'Boop! Hehe, that tickles.', mood: 'excited' },
  { text: "I'm thinking about… thinking. Very deep.", mood: 'curious' },
  { text: 'Fun fact: most of an octopus’s neurons are in its arms!', mood: 'curious' },
  { text: 'Our own floating island! Mind the edge.', mood: 'excited' },
  { text: 'Mistakes are just practice wearing a disguise.', mood: 'encouraging' },
  { text: 'Fun fact: honeybees can learn the idea of zero!', mood: 'curious' },
  { text: 'My favourite snack? Brain-teasers. Extra crunchy.', mood: 'happy' },
  { text: 'Is that castle… a brain? I feel seen.', mood: 'happy' },
];

/** How long a speech bubble stays up. */
const LINE_MS = 4500;

/** The student on the home island, with Mo, who says hello once (or is busy, without one) and answers a tap. */
export function StudentOnMap({ scale, moving, hello }: { scale: number; moving: boolean; hello: string | null }) {
  const [line, setLine] = useState(-1);
  const [talking, setTalking] = useState(true);
  const size = Math.max(68, 90 * scale);
  useEffect(() => {
    if (!talking) return;
    const id = setTimeout(() => setTalking(false), LINE_MS);
    return () => clearTimeout(id);
  }, [talking, line]);
  const says = line < 0 ? hello : LINES[line].text;

  return (
    <View
      pointerEvents="box-none"
      style={[styles.spot, { left: STUDENT_SPOT.x * scale - size / 2, top: STUDENT_SPOT.y * scale - size * 0.93 }]}>
      <Student
        mood={talking && line >= 0 ? LINES[line].mood : 'happy'}
        size={size}
        animated={moving}
        onPress={() => {
          tapFeedback();
          setLine((i) => (i + 1) % LINES.length);
          setTalking(true);
        }}
      />
      {talking && says ? (
        <View pointerEvents="none" style={[styles.below, { top: size + 4, left: size / 2 - 64 }]}>
          <PopIn key={line}>
            <View style={styles.bubble} accessibilityLiveRegion="polite">
              <AppText variant="label">{says}</AppText>
              <View style={styles.tail} />
            </View>
          </PopIn>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  spot: { position: 'absolute' },
  // Under their feet, where it covers grass and sky but never a building or its sign.
  below: { position: 'absolute', width: 208, alignItems: 'flex-start' },
  bubble: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: palette.lavender.base,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  tail: {
    position: 'absolute',
    left: 56,
    top: -7,
    width: 12,
    height: 12,
    backgroundColor: colors.surface,
    borderLeftWidth: 2,
    borderTopWidth: 2,
    borderColor: palette.lavender.base,
    transform: [{ rotate: '45deg' }],
  },
});
