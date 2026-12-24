import Constants from 'expo-constants';
import { Platform } from 'react-native';

/** The port `npm run dev` uses in server/. */
const DEV_PORT = 8787;

/** While developing, the match server runs on the same computer as the app's dev server. */
function devUrl(): string | null {
  const host = Platform.OS === 'web' ? window.location.hostname : Constants.expoConfig?.hostUri?.split(':')[0];
  return host ? `http://${host}:${DEV_PORT}` : null;
}

/**
 * Where the match server is. A build made without EXPO_PUBLIC_MATCH_URL has no server, so it
 * shows nothing about online play and never connects to anything.
 */
export const MATCH_URL: string | null = process.env.EXPO_PUBLIC_MATCH_URL || (__DEV__ ? devUrl() : null);
