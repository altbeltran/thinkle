import { Check, Flame, Rocket, Sparkles, Star, Timer, Wind, Zap, type LucideIcon } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';

import { useReduceMotion } from '@/hooks/useMotion';
import { colors, fonts, palette, radius } from '@/theme/tokens';
import { Mo } from '../Mo';
import { AppText } from '../ui/AppText';

export type FeedbackTone = 'correct' | 'quick' | 'gentle' | 'combo' | 'level' | 'time' | 'power' | 'golden' | 'attack';

export interface FeedbackState {
  id: number;
  tone: FeedbackTone;
  text: string;
}

export const LOOK: Record<FeedbackTone, { bg: string; fg: string; icon: LucideIcon; big?: boolean }> = {
  correct: { bg: colors.successSoft, fg: colors.success, icon: Check },
  quick: { bg: palette.sunshine.soft, fg: palette.sunshine.deep, icon: Zap },
  gentle: { bg: palette.lavender.soft, fg: palette.lavender.deep, icon: Sparkles },
  combo: { bg: palette.coral.deep, fg: '#FFFFFF', icon: Flame, big: true },
  level: { bg: palette.sky.deep, fg: '#FFFFFF', icon: Rocket, big: true },
  time: { bg: palette.mint.deep, fg: '#FFFFFF', icon: Timer, big: true },
  // Level-reward abilities (Boost, Shield, Freeze, Calm Clock).
  power: { bg: palette.grape.deep, fg: '#FFFFFF', icon: Sparkles, big: true },
  golden: { bg: palette.sunshine.base, fg: palette.sunshine.deep, icon: Star, big: true },
  // A Story monster blows some time away.
  attack: { bg: palette.coral.soft, fg: palette.coral.deep, icon: Wind },
};

/**
 * A friendly word after each answer, with an icon so color is never the only signal.
 * Big moments (combos, level-ups, bonus time) get a bolder, bouncier badge.
 * With `mo`, Mo stands beside it and reacts: a hop for right answers, a wink after a miss.
 */
export function FeedbackToast({ feedback, mo = false }: { feedback: FeedbackState | null; mo?: boolean }) {
  const reduceMotion = useReduceMotion();
  const look = feedback ? LOOK[feedback.tone] : null;
  const soft = feedback?.tone === 'gentle' || feedback?.tone === 'attack';
  const cheer = feedback && !soft ? feedback.id : 0;
  return (
    <View style={[styles.slot, mo && styles.withMo]} accessibilityLiveRegion="polite" pointerEvents="none">
      {mo ? (
        <View style={styles.mo} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <Mo
            size={46}
            animated={false}
            cheerKey={cheer}
            mood={!feedback ? 'happy' : soft ? 'encouraging' : 'excited'}
          />
        </View>
      ) : null}
      {feedback && look ? (
        <Animated.View
          key={feedback.id}
          entering={
            reduceMotion ? undefined : look.big ? ZoomIn.springify().damping(9).stiffness(220) : ZoomIn.duration(180)
          }
          style={[styles.toast, look.big && styles.big, { backgroundColor: look.bg }]}>
          <look.icon size={look.big ? 20 : 18} color={look.fg} strokeWidth={3} />
          <AppText
            variant="subheading"
            color={look.fg}
            numberOfLines={1}
            adjustsFontSizeToFit
            style={[{ fontFamily: fonts.black, flexShrink: 1 }, look.big && { fontSize: 18 }]}>
            {feedback.text}
          </AppText>
        </Animated.View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  slot: { height: 44, alignItems: 'center', justifyContent: 'center' },
  withMo: { paddingHorizontal: 52 },
  mo: { position: 'absolute', left: -4, bottom: -4 },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    height: 38,
    borderRadius: radius.pill,
  },
  big: { height: 42, paddingHorizontal: 20 },
});
