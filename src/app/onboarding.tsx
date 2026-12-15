import { router } from 'expo-router';
import { ArrowRight, Heart, ShieldCheck, Sparkles } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeInRight } from 'react-native-reanimated';

import { GameArt } from '@/components/game/GameArt';
import { Mascot, type MascotMood } from '@/components/Mascot';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { IconBubble } from '@/components/ui/IconBubble';
import { Screen } from '@/components/ui/Screen';
import { GAMES } from '@/games/registry';
import { useReduceMotion } from '@/hooks/useMotion';
import { useSettings } from '@/store/settings';
import { colors, fonts, palette, radius, spacing } from '@/theme/tokens';

interface Slide {
  mood: MascotMood;
  title: string;
  body: string;
}

const SLIDES: Slide[] = [
  {
    mood: 'excited',
    title: "Hi, I'm Mo!",
    body: "I'm your brain buddy. Together we'll play quick puzzle games with colors, numbers and patterns — just for fun.",
  },
  {
    mood: 'curious',
    title: '7 playful brain games',
    body: 'Colors, focus, math, memory, logic and speed. Every game explains itself before you start.',
  },
  {
    mood: 'encouraging',
    title: 'Grow at your own pace',
    body: 'Earn XP, level up and collect badges. Practice mode has no clock, and missing a day is totally fine.',
  },
];

export default function Onboarding() {
  const [index, setIndex] = useState(0);
  const update = useSettings((s) => s.update);
  const reduceMotion = useReduceMotion();
  const slide = SLIDES[index];
  const last = index === SLIDES.length - 1;

  const finish = () => {
    update({ onboarded: true });
    router.replace('/home');
  };

  return (
    <Screen scroll contentStyle={{ flex: 1, justifyContent: 'space-between' }}>
      <View style={styles.topBar}>
        <View style={styles.dots} accessibilityLabel={`Step ${index + 1} of ${SLIDES.length}`} accessible>
          {SLIDES.map((_, i) => (
            <View key={i} style={[styles.dot, i === index && styles.dotActive]} />
          ))}
        </View>
        {!last ? (
          <Pressable accessibilityRole="button" onPress={finish} hitSlop={12} style={styles.skip}>
            <AppText variant="label" color={colors.textMuted}>
              Skip
            </AppText>
          </Pressable>
        ) : null}
      </View>

      <Animated.View key={index} entering={reduceMotion ? undefined : FadeInRight.duration(350)} style={styles.body}>
        <Mascot mood={slide.mood} size={180} />
        <AppText variant="title" center>
          {slide.title}
        </AppText>
        <AppText center color={colors.textMuted} style={{ maxWidth: 360 }}>
          {slide.body}
        </AppText>

        {index === 1 ? (
          <View style={styles.gameGrid}>
            {GAMES.map((g) => (
              <View key={g.id} style={styles.gameChip} accessible accessibilityLabel={g.name}>
                <GameArt id={g.id} size={44} />
                <AppText
                  variant="caption"
                  center
                  numberOfLines={2}
                  style={{ fontFamily: fonts.bold, fontSize: 12, lineHeight: 15 }}>
                  {g.name}
                </AppText>
              </View>
            ))}
          </View>
        ) : null}

        {index === 2 ? (
          <View style={{ gap: spacing.sm, alignSelf: 'stretch' }}>
            <Promise icon={Sparkles} hue="sunshine" text="Friendly feedback — no scolding, ever." />
            <Promise icon={Heart} hue="coral" text="No ads, no chat, no loot boxes." />
            <Promise icon={ShieldCheck} hue="mint" text="No sign-up. Your progress stays on this device." />
          </View>
        ) : null}
      </Animated.View>

      <Button
        label={last ? "Let's play!" : 'Next'}
        iconRight={ArrowRight}
        onPress={() => (last ? finish() : setIndex((i) => i + 1))}
        fullWidth
      />
    </Screen>
  );
}

function Promise({ icon, hue, text }: { icon: typeof Heart; hue: 'sunshine' | 'coral' | 'mint'; text: string }) {
  return (
    <View style={[styles.promise, { backgroundColor: palette[hue].soft }]}>
      <IconBubble icon={icon} hue={hue} size={36} filled />
      <AppText variant="label" style={{ flex: 1 }}>
        {text}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44 },
  dots: { flexDirection: 'row', gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.border },
  dotActive: { width: 24, backgroundColor: colors.primary },
  skip: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 8 },
  body: { alignItems: 'center', gap: spacing.md, flex: 1, justifyContent: 'center', paddingVertical: spacing.lg },
  gameGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10, marginTop: spacing.xs },
  gameChip: {
    width: 100,
    alignItems: 'center',
    gap: 4,
    padding: 8,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  promise: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.sm,
    borderRadius: radius.md,
  },
});
