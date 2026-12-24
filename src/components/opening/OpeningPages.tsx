import { StatusBar } from 'expo-status-bar';
import { ArrowRight, ChevronLeft, FastForward, X } from 'lucide-react-native';
import { useCallback, useEffect, useState } from 'react';
import { BackHandler, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { TalkBox } from '@/components/ui/TalkBox';
import { haptic, playSound, type SoundName } from '@/lib/feedback';
import { OPENING, type OpeningScene } from '@/story/opening';
import { colors, fonts, maxContentWidth, palette, radius, shadows, spacing } from '@/theme/tokens';
import { OpeningStage } from './OpeningStage';

/** About how much of the screen the words take, so the picture stays above them. */
const WORDS = 186;

const SOUND: Partial<Record<OpeningScene, SoundName>> = {
  bright: 'storyBright',
  fog: 'storyFog',
  muddle: 'rumble',
  keys: 'whoosh',
  light: 'storyLight',
  you: 'golden',
};
const SPEAKER = {
  muddle: { who: 'The Brain Fog', color: '#4B3F8F', edge: '#8A7FC4' },
  mo: { who: 'Mo', color: palette.coral.deep, edge: palette.coral.base },
};

export interface OpeningProps {
  /** Watched again from Story, so it goes back there. */
  again: boolean;
  /** The story is over, or was skipped. */
  onLeave: () => void;
}

/** How it all began, as pictures you tap through: for players who want less movement, and for when the film can't play. */
export function OpeningPages({ again, onLeave }: OpeningProps) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [index, setIndex] = useState(0);
  const page = OPENING[index];
  const last = index === OPENING.length - 1;
  const bottom = Math.max(insets.bottom, spacing.sm) + spacing.xs;

  useEffect(() => {
    const sound = SOUND[page.scene];
    if (sound) playSound(sound);
    if (page.scene === 'muddle') haptic('celebrate');
  }, [page.scene]);

  const next = () => {
    haptic('tap');
    setIndex((i) => Math.min(i + 1, OPENING.length - 1));
  };
  const back = useCallback(() => setIndex((i) => Math.max(0, i - 1)), []);

  // The phone's own back button turns a page back, and leaves from the first page.
  useEffect(() => {
    if (index === 0) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      back();
      return true;
    });
    return () => sub.remove();
  }, [index, back]);

  return (
    <View style={styles.root}>
      <StatusBar style={index < 2 ? 'dark' : 'light'} />
      {/* Anywhere on the picture goes on, like the box. Screen readers use the box. */}
      <Pressable
        style={StyleSheet.absoluteFill}
        onPress={next}
        disabled={last}
        accessible={false}
        focusable={false}
        importantForAccessibility="no">
        <OpeningStage scene={page.scene} width={width} height={height} covered={WORDS + bottom} />
      </Pressable>

      <View style={[styles.top, { paddingTop: insets.top + spacing.xs }]} pointerEvents="box-none">
        <View style={styles.row} pointerEvents="box-none">
          {index > 0 ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Page before"
              onPress={back}
              hitSlop={6}
              style={[styles.round, shadows.soft]}>
              <ChevronLeft size={24} color={colors.text} strokeWidth={2.8} />
            </Pressable>
          ) : (
            <View style={[styles.title, shadows.soft]}>
              <AppText variant="label" style={{ fontFamily: fonts.black }}>
                How it all began
              </AppText>
            </View>
          )}
          {last ? null : (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={again ? 'Close the story' : 'Skip the story'}
              onPress={onLeave}
              hitSlop={6}
              style={[styles.skip, shadows.soft]}>
              <AppText variant="label" style={{ fontFamily: fonts.black }}>
                {again ? 'Close' : 'Skip'}
              </AppText>
              {again ? (
                <X size={16} color={colors.text} strokeWidth={3} />
              ) : (
                <FastForward size={15} color={colors.text} fill={colors.text} />
              )}
            </Pressable>
          )}
        </View>
      </View>

      <View style={[styles.bottom, { paddingBottom: bottom }]} pointerEvents="box-none">
        <View style={styles.words}>
          <TalkBox
            text={page.text}
            index={index}
            count={OPENING.length}
            onNext={last ? undefined : next}
            {...(page.who ? SPEAKER[page.who] : null)}
          />
          {last ? (
            <Button
              label={again ? 'Back to Thinkle' : 'That’s me!'}
              iconRight={ArrowRight}
              variant="sunny"
              onPress={onLeave}
              fullWidth
            />
          ) : null}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#1B1B52', overflow: 'hidden' },
  top: { position: 'absolute', left: 0, right: 0, top: 0, paddingHorizontal: spacing.md, alignItems: 'center' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    maxWidth: maxContentWidth,
    minHeight: 48,
  },
  title: { backgroundColor: colors.surface, borderRadius: radius.pill, paddingHorizontal: 16, paddingVertical: 9 },
  round: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  skip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 40,
    paddingHorizontal: 16,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    marginLeft: 'auto',
  },
  bottom: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: spacing.md, alignItems: 'center' },
  words: { width: '100%', maxWidth: maxContentWidth, gap: spacing.sm },
});
