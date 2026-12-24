import { useEffect, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';

import { useReduceMotion } from '@/hooks/useMotion';
import { playSound } from '@/lib/feedback';
import { fonts, palette, type Hue } from '@/theme/tokens';
import { MATCH_MONSTER, Student } from '../Student';
import { AppText } from '../ui/AppText';
import { SlideIn } from '../ui/SlideIn';
import { SparkBurst } from '../ui/SparkBurst';

const STEPS = ['3', '2', '1', 'Go!'];
const STEP_MS = 700;

export interface CountdownProps {
  hue: Hue;
  onDone: () => void;
  /** In a duel, you and the rival rush in from each side. */
  rival?: { name: string; art: ReactNode };
}

/** 3-2-1-Go! Calls onDone once, and cleans up if the screen closes early. */
export function Countdown({ hue, onDone, rival }: CountdownProps) {
  const [step, setStep] = useState(0);
  const reduceMotion = useReduceMotion();
  const color = palette[hue].deep;

  useEffect(() => {
    playSound(step === STEPS.length - 1 ? 'go' : 'tick');
    const id = setTimeout(
      () => {
        if (step === STEPS.length - 1) onDone();
        else setStep((s) => s + 1);
      },
      step === STEPS.length - 1 ? 450 : STEP_MS,
    );
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  return (
    <View style={[styles.root, { backgroundColor: palette[hue].soft }]}>
      {rival ? (
        <View style={styles.versus}>
          <SlideIn from="left" style={styles.side}>
            <Student mood="excited" size={Math.round(124 * MATCH_MONSTER)} />
            <AppText variant="subheading" style={{ fontFamily: fonts.black }}>
              You
            </AppText>
          </SlideIn>
          <AppText variant="title" color={color}>
            VS
          </AppText>
          <SlideIn from="right" style={styles.side}>
            {rival.art}
            <AppText variant="subheading" numberOfLines={1} style={{ fontFamily: fonts.black }}>
              {rival.name}
            </AppText>
          </SlideIn>
        </View>
      ) : (
        <Student mood="excited" size={150} cheerKey={step} />
      )}
      <View>
        <SparkBurst trigger={step + 1} size={260} />
        <Animated.View key={step} entering={reduceMotion ? undefined : ZoomIn.duration(260)}>
          <AppText
            accessibilityLiveRegion="assertive"
            accessibilityLabel={STEPS[step] === 'Go!' ? 'Go!' : `Starting in ${STEPS[step]}`}
            color={color}
            style={{ fontFamily: fonts.black, fontSize: 96, lineHeight: 110 }}>
            {STEPS[step]}
          </AppText>
        </Animated.View>
      </View>
      <AppText variant="subheading" color={color}>
        Get ready…
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    zIndex: 10,
    overflow: 'hidden',
  },
  versus: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4 },
  side: { alignItems: 'center', flexShrink: 1 },
});
