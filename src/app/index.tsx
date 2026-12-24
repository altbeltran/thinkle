import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useEffect, useRef } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, ZoomIn } from 'react-native-reanimated';

import { Mo } from '@/components/Mo';
import { Student } from '@/components/Student';
import { AppText } from '@/components/ui/AppText';
import { Backdrop } from '@/components/ui/Backdrop';
import { useReduceMotion } from '@/hooks/useMotion';
import { useGuide } from '@/store/guide';
import { useSettings } from '@/store/settings';
import { useWardrobe } from '@/store/wardrobe';
import { colors, fonts, palette } from '@/theme/tokens';

const SPLASH_MS = 1700;

/** Animated splash: the logo with Mo, and your student once you have one. Everyone sees the opening film once after it. */
export default function Splash() {
  const onboarded = useSettings((s) => s.onboarded);
  const chosen = useWardrobe((s) => s.chosen);
  const sawFilm = useGuide((s) => s.sawFilm);
  const reduceMotion = useReduceMotion();

  const left = useRef(false);
  const go = () => {
    if (left.current) return;
    left.current = true;
    router.replace(!sawFilm ? '/opening' : onboarded ? '/home' : '/onboarding');
  };

  useEffect(() => {
    const id = setTimeout(go, reduceMotion ? 900 : SPLASH_MS);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <Pressable
      style={styles.root}
      onPress={go}
      accessibilityRole="button"
      accessibilityLabel="Thinkle. Play. Think. Discover. Tap to continue.">
      <Backdrop />
      <View style={styles.center}>
        <Animated.View entering={reduceMotion ? undefined : ZoomIn.springify().damping(12)}>
          {chosen ? <Student mood="excited" size={210} /> : <Mo mood="excited" size={180} />}
        </Animated.View>
        <Animated.View
          entering={reduceMotion ? undefined : FadeInDown.delay(250).duration(500)}
          style={{ alignItems: 'center' }}>
          <AppText variant="display" style={styles.logo}>
            Think<Text style={[styles.logo, { color: palette.coral.deep }]}>le</Text>
          </AppText>
          <AppText variant="subheading" color={colors.textMuted}>
            Play. Think. Discover.
          </AppText>
        </Animated.View>
      </View>
      <Animated.View entering={reduceMotion ? undefined : FadeIn.delay(600)} style={styles.footer}>
        <AppText variant="caption" color={colors.textMuted}>
          a game by
        </AppText>
        <Image
          source={require('../../assets/images/momentra-labs.png')}
          style={styles.studioLogo}
          contentFit="contain"
          accessibilityLabel="Momentra Labs"
          accessible
        />
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8 },
  logo: { fontSize: 46, lineHeight: 54, color: colors.primaryDeep, fontFamily: fonts.black, letterSpacing: -0.5 },
  footer: { position: 'absolute', bottom: 40, left: 0, right: 0, alignItems: 'center', gap: 8 },
  // Official horizontal logo (2400×313) from the Momentra Labs brand kit.
  studioLogo: { width: 168, aspectRatio: 2400 / 313 },
});
