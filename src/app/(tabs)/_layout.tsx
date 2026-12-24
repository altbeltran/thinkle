import { Castle, Gamepad2, PawPrint, Swords, UserRound, type LucideIcon } from 'lucide-react-native';
import { Tabs, type BottomTabBarProps } from 'expo-router/tabs';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { TabTip } from '@/components/guide/TabTip';
import { AppText } from '@/components/ui/AppText';
import { Bouncy } from '@/components/ui/Bouncy';
import { useReduceMotion } from '@/hooks/useMotion';
import { isTip } from '@/guide/guide';
import { tapFeedback } from '@/lib/feedback';
import { useGuide } from '@/store/guide';
import { colors, fonts, palette, radius, shadows } from '@/theme/tokens';

const TABS: Record<string, { label: string; icon: LucideIcon; hue: keyof typeof palette }> = {
  home: { label: 'World', icon: Castle, hue: 'lavender' },
  games: { label: 'Play', icon: Gamepad2, hue: 'sky' },
  monsters: { label: 'Monsters', icon: PawPrint, hue: 'mint' },
  arena: { label: 'Battle', icon: Swords, hue: 'coral' },
  progress: { label: 'Profile', icon: UserRound, hue: 'peach' },
};

export default function TabsLayout() {
  return (
    <Tabs screenOptions={{ headerShown: false }} tabBar={(props) => <PlayfulTabBar {...props} />}>
      <Tabs.Screen name="home" options={{ title: 'World' }} />
      <Tabs.Screen name="games" options={{ title: 'Play' }} />
      <Tabs.Screen name="monsters" options={{ title: 'Monsters' }} />
      <Tabs.Screen name="arena" options={{ title: 'Battle' }} />
      <Tabs.Screen name="progress" options={{ title: 'Profile' }} />
    </Tabs>
  );
}

function PlayfulTabBar({ state, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const here = state.routes[state.index].name;
  return (
    <View pointerEvents="box-none" style={[styles.wrap, { paddingBottom: Math.max(insets.bottom, 12) }]}>
      <TabTip tab={here} />
      <View style={[styles.bar, shadows.raised]} accessibilityRole="tablist">
        {state.routes.map((route, index) => {
          const tab = TABS[route.name];
          if (!tab) return null;
          const focused = state.index === index;
          return (
            <TabItem
              key={route.key}
              tab={tab}
              focused={focused}
              onPress={() => {
                if (!focused) {
                  tapFeedback();
                  // Leaving a tab with its tip still open counts as having read it.
                  if (isTip(here)) useGuide.getState().tipSeen(here);
                  navigateToTab(route.key);
                }
              }}
            />
          );
        })}
      </View>
    </View>
  );
}

/** One tab: when chosen, its colored bubble springs open and the icon does a little hop. */
function TabItem({ tab, focused, onPress }: { tab: (typeof TABS)[string]; focused: boolean; onPress: () => void }) {
  const reduceMotion = useReduceMotion();
  const hue = palette[tab.hue];
  const Icon = tab.icon;
  const on = useSharedValue(focused ? 1 : 0);
  const hop = useSharedValue(0);

  useEffect(() => {
    if (reduceMotion) {
      on.value = focused ? 1 : 0;
      return;
    }
    on.value = withSpring(focused ? 1 : 0, { damping: 12, stiffness: 220 });
    if (focused) {
      hop.value = withSequence(
        withTiming(-7, { duration: 120, easing: Easing.out(Easing.quad) }),
        withSpring(0, { damping: 6, stiffness: 260 }),
      );
    }
  }, [focused, reduceMotion, on, hop]);

  const pill = useAnimatedStyle(() => ({
    opacity: on.value,
    transform: [{ scaleX: 0.5 + on.value * 0.5 }, { scaleY: 0.7 + on.value * 0.3 }],
  }));
  const icon = useAnimatedStyle(() => ({
    transform: [{ translateY: hop.value }, { rotate: `${hop.value * 1.4}deg` }],
  }));

  return (
    <Bouncy
      scaleTo={0.88}
      accessibilityRole="tab"
      accessibilityLabel={tab.label}
      accessibilityState={{ selected: focused }}
      onPress={onPress}
      style={styles.item}>
      <View style={styles.pill}>
        <Animated.View style={[StyleSheet.absoluteFill, styles.pillFill, { backgroundColor: hue.soft }, pill]} />
        <Animated.View style={icon}>
          <Icon size={24} color={focused ? hue.deep : colors.textMuted} strokeWidth={focused ? 2.6 : 2.2} />
        </Animated.View>
      </View>
      <AppText
        variant="caption"
        color={focused ? hue.deep : colors.textMuted}
        style={{ fontFamily: focused ? fonts.black : fonts.bold, fontSize: 12, lineHeight: 15 }}>
        {tab.label}
      </AppText>
    </Bouncy>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, bottom: 0, alignItems: 'center', paddingHorizontal: 16 },
  bar: {
    flexDirection: 'row',
    width: '100%',
    maxWidth: 520,
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    borderWidth: 1.5,
    borderColor: colors.border,
    paddingVertical: 8,
    paddingHorizontal: 6,
  },
  item: { flex: 1, alignItems: 'center', gap: 2, minHeight: 56, justifyContent: 'center' },
  pill: { width: 56, height: 34, alignItems: 'center', justifyContent: 'center' },
  pillFill: { borderRadius: radius.pill },
});
