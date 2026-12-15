import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

import { useSettings } from '@/store/settings';

export type SoundName =
  | 'correct1'
  | 'correct2'
  | 'correct3'
  | 'correct4'
  | 'correct5'
  | 'gentle'
  | 'tick'
  | 'tickLast'
  | 'go'
  | 'tap'
  | 'combo'
  | 'levelUp'
  | 'timeBonus'
  | 'complete'
  | 'fanfare';

const SOURCES: Record<SoundName, number> = {
  correct1: require('../../assets/sounds/correct1.wav'),
  correct2: require('../../assets/sounds/correct2.wav'),
  correct3: require('../../assets/sounds/correct3.wav'),
  correct4: require('../../assets/sounds/correct4.wav'),
  correct5: require('../../assets/sounds/correct5.wav'),
  gentle: require('../../assets/sounds/gentle.wav'),
  tick: require('../../assets/sounds/tick.wav'),
  tickLast: require('../../assets/sounds/tickLast.wav'),
  go: require('../../assets/sounds/go.wav'),
  tap: require('../../assets/sounds/tap.wav'),
  combo: require('../../assets/sounds/combo.wav'),
  levelUp: require('../../assets/sounds/levelUp.wav'),
  timeBonus: require('../../assets/sounds/timeBonus.wav'),
  complete: require('../../assets/sounds/complete.wav'),
  fanfare: require('../../assets/sounds/fanfare.wav'),
};

const CORRECT_LADDER: SoundName[] = ['correct1', 'correct2', 'correct3', 'correct4', 'correct5'];

const players: Partial<Record<SoundName, AudioPlayer>> = {};
let audioModeSet = false;

function getPlayer(name: SoundName): AudioPlayer | null {
  try {
    if (!audioModeSet) {
      audioModeSet = true;
      // Respect the silent switch on iOS: these are optional UI sounds.
      setAudioModeAsync({ playsInSilentMode: false }).catch(() => {});
    }
    players[name] ??= createAudioPlayer(SOURCES[name]);
    return players[name] ?? null;
  } catch {
    return null;
  }
}

export function playSound(name: SoundName): void {
  if (!useSettings.getState().soundOn) return;
  const player = getPlayer(name);
  if (!player) return;
  try {
    player.seekTo(0).catch(() => {});
    player.play();
  } catch {
    // Sound is a nice-to-have; never let it break gameplay.
  }
}

type HapticKind = 'success' | 'gentle' | 'tap' | 'celebrate';

export function haptic(kind: HapticKind): void {
  if (Platform.OS === 'web' || !useSettings.getState().hapticsOn) return;
  const run = () => {
    switch (kind) {
      case 'success':
        return Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      case 'celebrate':
        return Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      case 'gentle':
        return Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft);
      case 'tap':
        return Haptics.selectionAsync();
    }
  };
  run()?.catch(() => {});
}

/**
 * Combined answer feedback used by every game. Correct answers climb a little
 * musical ladder as the streak grows, so a run of right answers *sounds* like progress.
 */
export function answerFeedback(correct: boolean, streak = 1): void {
  if (correct) {
    playSound(CORRECT_LADDER[Math.min(Math.max(streak, 1), CORRECT_LADDER.length) - 1]);
    haptic('success');
  } else {
    playSound('gentle');
    haptic('gentle');
  }
}

/** Warms up the players used during play so the first answer has no delay. */
export function preloadGameSounds(): void {
  for (const name of [...CORRECT_LADDER, 'gentle', 'tick', 'tickLast', 'combo', 'levelUp', 'timeBonus'] as const) {
    getPlayer(name);
  }
}

/** Releases all cached players (e.g. when the app is closed). */
export function releaseSounds(): void {
  for (const key of Object.keys(players) as SoundName[]) {
    try {
      players[key]?.release();
    } catch {
      // ignore
    }
    delete players[key];
  }
}
