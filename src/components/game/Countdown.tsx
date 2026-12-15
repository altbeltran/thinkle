import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';

import { useReduceMotion } from '@/hooks/useMotion';
import { playSound } from '@/lib/feedback';
import { fonts, palette, type Hue } from '@/theme/tokens';
import { Mascot } from '../Mascot';
import { AppText } from '../ui/AppText';

const STEPS = ['3', '2', '1', 'Go!'];
const STEP_MS = 700;

/** 3-2-1-Go! Calls onDone once, and cleans up if the screen closes early. */
export function Countdown({ hue, onDone }: { hue: Hue; onDone: () => void }) {
  const [step, setStep] = useState(0);
  const reduceMotion = useReduceMotion();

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
      <Mascot mood="excited" size={130} />
      <Animated.View key={step} entering={reduceMotion ? undefined : ZoomIn.duration(260)}>
        <AppText
          accessibilityLiveRegion="assertive"
          accessibilityLabel={STEPS[step] === 'Go!' ? 'Go!' : `Starting in ${STEPS[step]}`}
          color={palette[hue].deep}
          style={{ fontFamily: fonts.black, fontSize: 96, lineHeight: 110 }}>
          {STEPS[step]}
        </AppText>
      </Animated.View>
      <AppText variant="subheading" color={palette[hue].deep}>
        Get ready…
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', gap: 8, zIndex: 10 },
});
