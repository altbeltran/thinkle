import { Nunito_600SemiBold } from '@expo-google-fonts/nunito/600SemiBold';
import { Nunito_700Bold } from '@expo-google-fonts/nunito/700Bold';
import { Nunito_800ExtraBold } from '@expo-google-fonts/nunito/800ExtraBold';
import { Nunito_900Black } from '@expo-google-fonts/nunito/900Black';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { watchPurchases } from '@/lib/purchases';
import { useDuel } from '@/store/duel';
import { PLUS_OPEN_BUILD, useEntitlements } from '@/store/entitlements';
import { useStoresHydrated } from '@/store/hydration';
import { useProgress } from '@/store/progress';
import { useStory } from '@/store/story';
import { useWorld } from '@/store/world';
import { colors } from '@/theme/tokens';

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Nunito_600SemiBold,
    Nunito_700Bold,
    Nunito_800ExtraBold,
    Nunito_900Black,
  });
  const hydrated = useStoresHydrated();
  const ready = (fontsLoaded || !!fontError) && hydrated;

  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => {});
  }, [ready]);

  // Once saved data is in: start the village, keep lands and rivals opened before Plus existed, then ask the store about Plus.
  useEffect(() => {
    if (!hydrated) return;
    useWorld.getState().found(useProgress.getState().stats);
    // Skipped in test builds with everything open, where having opened a land says nothing.
    if (!PLUS_OPEN_BUILD) {
      useEntitlements.getState().keepWhatWasOpen(useStory.getState().stars, useDuel.getState().wins);
    }
    return watchPurchases();
  }, [hydrated]);

  if (!ready) return null;

  return (
    <>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
          animation: 'slide_from_right',
        }}>
        <Stack.Screen name="index" options={{ animation: 'fade' }} />
        <Stack.Screen name="opening" options={{ animation: 'fade', gestureEnabled: false }} />
        <Stack.Screen name="onboarding" options={{ animation: 'fade', gestureEnabled: false }} />
        <Stack.Screen name="student" options={{ animation: 'fade', gestureEnabled: false }} />
        <Stack.Screen name="(tabs)" options={{ animation: 'fade' }} />
        <Stack.Screen name="game/[id]" options={{ gestureEnabled: false, animation: 'slide_from_bottom' }} />
        <Stack.Screen name="results" options={{ gestureEnabled: false, animation: 'fade' }} />
        <Stack.Screen name="battle/[level]" options={{ gestureEnabled: false, animation: 'slide_from_bottom' }} />
        <Stack.Screen name="victory" options={{ gestureEnabled: false, animation: 'fade' }} />
        <Stack.Screen name="rivals" />
        <Stack.Screen name="rewards" />
        <Stack.Screen name="plus" />
        <Stack.Screen name="wardrobe" />
        <Stack.Screen name="my-workout" />
        <Stack.Screen name="history" />
        <Stack.Screen name="privacy" />
        <Stack.Screen name="settings" />
        <Stack.Screen name="duel/[rival]" options={{ gestureEnabled: false, animation: 'slide_from_bottom' }} />
        <Stack.Screen name="friend" options={{ gestureEnabled: false }} />
        <Stack.Screen name="quick" options={{ gestureEnabled: false }} />
        <Stack.Screen name="duel-result" options={{ gestureEnabled: false, animation: 'fade' }} />
      </Stack>
    </>
  );
}
