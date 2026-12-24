import { useEffect, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  ZoomIn,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { LOOK, type FeedbackState } from '@/components/game/FeedbackToast';
import type { HudPop } from '@/components/game/Hud';
import { AppText } from '@/components/ui/AppText';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { DUEL_MAX_POWER } from '@/duel/rules';
import { useReduceMotion } from '@/hooks/useMotion';
import { colors, fonts, palette, spacing } from '@/theme/tokens';

export interface PowerNote {
  id: number;
  text: string;
  good: boolean;
}

/** One side of the tug-of-war: who it is, how much power they have, and what just happened. */
export function PowerRow({
  avatar,
  name,
  power,
  hue,
  pop,
  note,
  says = null,
  below,
}: {
  avatar: ReactNode;
  name: string;
  power: number;
  hue: 'lavender' | 'coral';
  pop: HudPop | null;
  note: PowerNote | null;
  /** A friendly word after an answer. For a moment it takes the place of the name, where phones have no room for more. */
  says?: FeedbackState | null;
  /** Extra content under the bar (a bot rival's desk). */
  below?: ReactNode;
}) {
  return (
    <View style={styles.row}>
      <View style={styles.avatar}>{avatar}</View>
      <View style={{ flex: 1, gap: 3 }}>
        <View style={styles.rowHead}>
          {says ? (
            <Words key={says.id} says={says} />
          ) : (
            <AppText variant="label" numberOfLines={1} style={{ flex: 1, fontFamily: fonts.black }}>
              {name}
            </AppText>
          )}
          {note ? (
            <AppText
              variant="caption"
              color={note.good ? palette.coral.deep : colors.textMuted}
              style={{ fontFamily: fonts.heavy }}
              accessibilityLiveRegion="polite">
              {note.text}
            </AppText>
          ) : null}
          <View style={styles.hit}>{pop ? <Hit key={pop.id} text={pop.text} color={palette[hue].deep} /> : null}</View>
          <AppText
            variant="caption"
            color={colors.textMuted}
            style={{ fontFamily: fonts.bold, minWidth: 34, textAlign: 'right' }}>
            {`${power}/${DUEL_MAX_POWER}`}
          </AppText>
        </View>
        <ProgressBar
          value={power / DUEL_MAX_POWER}
          hue={hue}
          height={12}
          label={`${name} power: ${power} of ${DUEL_MAX_POWER}`}
        />
        {below}
      </View>
    </View>
  );
}

function Words({ says }: { says: FeedbackState }) {
  const reduceMotion = useReduceMotion();
  const look = LOOK[says.tone];
  const ink = look.fg === '#FFFFFF' ? look.bg : look.fg;
  return (
    <Animated.View
      entering={reduceMotion ? undefined : ZoomIn.duration(160)}
      style={styles.words}
      accessibilityLiveRegion="polite">
      <look.icon size={15} color={ink} strokeWidth={3} />
      <AppText
        variant="label"
        color={ink}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.8}
        style={{ flexShrink: 1, fontFamily: fonts.black, fontSize: 13 }}>
        {says.text}
      </AppText>
    </Animated.View>
  );
}

/** What a hit was worth, beside the number it changes. It has its own place, so it never covers a word, and it fades. */
function Hit({ text, color }: { text: string; color: string }) {
  const reduceMotion = useReduceMotion();
  const show = useSharedValue(0);
  useEffect(() => {
    show.set(
      withSequence(
        withTiming(1, { duration: reduceMotion ? 0 : 140 }),
        withDelay(700, withTiming(0, { duration: 240 })),
      ),
    );
  }, [show, reduceMotion]);
  const style = useAnimatedStyle(() => ({ opacity: show.get(), transform: [{ scale: 0.6 + 0.4 * show.get() }] }));
  return (
    <Animated.View style={style} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <AppText variant="label" color={color} style={{ fontFamily: fonts.black }}>
        {text}
      </AppText>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  avatar: { width: 40, height: 40 },
  rowHead: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  words: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 4, transformOrigin: 'left' },
  hit: { width: 22, alignItems: 'flex-end' },
});
