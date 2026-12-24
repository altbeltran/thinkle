import { router } from 'expo-router';
import { ArrowRight, Heart, ShieldCheck, Sparkles, type LucideIcon } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, { FadeInRight } from 'react-native-reanimated';

import { WakeMo } from '@/components/opening/WakeMo';
import { ChooseStudent } from '@/components/student/ChooseStudent';
import { Student } from '@/components/Student';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Confetti } from '@/components/ui/Confetti';
import { IconBubble } from '@/components/ui/IconBubble';
import { Screen } from '@/components/ui/Screen';
import { useReduceMotion } from '@/hooks/useMotion';
import { haptic, playSound } from '@/lib/feedback';
import { useGuide } from '@/store/guide';
import { useSettings } from '@/store/settings';
import { useWardrobe } from '@/store/wardrobe';
import { useWorld } from '@/store/world';
import { colors, fonts, palette, radius, spacing, type Hue } from '@/theme/tokens';

const STEPS = ['choose', 'wake', 'hello'] as const;

/** What Thinkle promises everyone, said once and kept in Settings. */
const PROMISES: readonly { icon: LucideIcon; hue: Hue; text: string }[] = [
  { icon: Sparkles, hue: 'sunshine', text: 'Mistakes are fine, and so are days off.' },
  { icon: Heart, hue: 'coral', text: 'No ads, no subscriptions, no loot boxes.' },
  { icon: ShieldCheck, hue: 'mint', text: 'No sign-up. Your progress stays on this device.' },
];

/** The welcome, after the story: choose who you are, wake Mo, and off to the village, where the guide takes over. */
export default function Onboarding() {
  const [index, setIndex] = useState(0);
  const reduceMotion = useReduceMotion();
  const short = useWindowDimensions().height < 700;
  const step = STEPS[index];

  const choose = () => {
    useWardrobe.getState().choose();
    setIndex(1);
  };
  const awake = () => {
    playSound('fanfare');
    haptic('celebrate');
    setIndex(2);
  };
  const finish = () => {
    useGuide.getState().start(useWorld.getState().castle);
    useSettings.getState().update({ onboarded: true });
    router.replace('/home');
  };

  return (
    <View style={{ flex: 1 }}>
      <Screen
        tight={short}
        contentStyle={{ flexGrow: 1 }}
        footer={
          step === 'choose' ? (
            <Button label="That’s me!" iconRight={ArrowRight} onPress={choose} fullWidth />
          ) : step === 'hello' ? (
            <Button label="Let’s go!" iconRight={ArrowRight} variant="sunny" onPress={finish} fullWidth />
          ) : undefined
        }>
        <View style={styles.top}>
          <View style={styles.dots} accessibilityLabel={`Step ${index + 1} of ${STEPS.length}`} accessible>
            {STEPS.map((s, i) => (
              <View key={s} style={[styles.dot, i === index && styles.dotNow]} />
            ))}
          </View>
          {step === 'wake' ? (
            <Pressable accessibilityRole="button" onPress={() => setIndex(2)} hitSlop={12} style={styles.skip}>
              <AppText variant="label" color={colors.textMuted}>
                Skip
              </AppText>
            </Pressable>
          ) : null}
        </View>

        <Animated.View
          key={step}
          needsOffscreenAlphaCompositing
          entering={reduceMotion ? undefined : FadeInRight.duration(350)}
          style={styles.body}>
          {step === 'choose' ? <ChooseStudent alone /> : null}
          {step === 'wake' ? <WakeMo onAwake={awake} /> : null}
          {step === 'hello' ? (
            <>
              <Student mood="excited" size={short ? 104 : 190} cheerKey={1} />
              <View style={{ gap: 6 }}>
                <AppText variant="title" center accessibilityLiveRegion="polite">
                  Mo is awake!
                </AppText>
                <AppText variant={short ? 'label' : 'body'} center color={colors.textMuted} style={{ maxWidth: 380 }}>
                  “My head is clear! You did that just by thinking. I’m Mo. Will you help me wake everyone else?”
                </AppText>
              </View>
              <View style={{ gap: spacing.xs, alignSelf: 'stretch' }}>
                {PROMISES.map((p) => (
                  <View key={p.text} style={[styles.promise, { backgroundColor: palette[p.hue].soft }]}>
                    <IconBubble icon={p.icon} hue={p.hue} size={short ? 28 : 34} filled />
                    <AppText variant={short ? 'caption' : 'label'} style={{ flex: 1, fontFamily: fonts.bold }}>
                      {p.text}
                    </AppText>
                  </View>
                ))}
              </View>
            </>
          ) : null}
        </Animated.View>
      </Screen>
      {step === 'hello' ? <Confetti count={26} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 36 },
  dots: { flexDirection: 'row', gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.border },
  dotNow: { width: 24, backgroundColor: colors.primary },
  skip: { minHeight: 36, justifyContent: 'center', paddingHorizontal: 8 },
  body: { alignItems: 'center', gap: spacing.sm, flexGrow: 1, justifyContent: 'center', paddingBottom: spacing.xs },
  promise: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.md,
  },
});
