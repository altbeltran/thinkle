import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

import type { GameId } from '@/games/types';
import type { Voice } from '@/monsters/catalog';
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
  | 'fanfare'
  // Inside the games.
  | 'step1'
  | 'step2'
  | 'step3'
  | 'step4'
  | 'step5'
  | 'step6'
  | 'pop'
  | 'splash'
  | 'whoosh'
  | 'golden'
  // The opening story.
  | 'storyBright'
  | 'storyFog'
  | 'storyLight'
  // What creatures say when you tap them.
  | Voice;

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
  step1: require('../../assets/sounds/step1.wav'),
  step2: require('../../assets/sounds/step2.wav'),
  step3: require('../../assets/sounds/step3.wav'),
  step4: require('../../assets/sounds/step4.wav'),
  step5: require('../../assets/sounds/step5.wav'),
  step6: require('../../assets/sounds/step6.wav'),
  pop: require('../../assets/sounds/pop.wav'),
  splash: require('../../assets/sounds/splash.wav'),
  whoosh: require('../../assets/sounds/whoosh.wav'),
  golden: require('../../assets/sounds/golden.wav'),
  storyBright: require('../../assets/sounds/storyBright.wav'),
  storyFog: require('../../assets/sounds/storyFog.wav'),
  storyLight: require('../../assets/sounds/storyLight.wav'),
  squeak: require('../../assets/sounds/squeak.wav'),
  bubble: require('../../assets/sounds/bubble.wav'),
  chime: require('../../assets/sounds/chime.wav'),
  rumble: require('../../assets/sounds/rumble.wav'),
  hum: require('../../assets/sounds/hum.wav'),
  beep: require('../../assets/sounds/beep.wav'),
};

const CORRECT_LADDER: SoundName[] = ['correct1', 'correct2', 'correct3', 'correct4', 'correct5'];

const STEPS: SoundName[] = ['step1', 'step2', 'step3', 'step4', 'step5', 'step6'];

/** One step of something longer (a star found, a lock opened): each step sounds a little higher. */
export function stepFeedback(step: number): void {
  playSound(STEPS[Math.min(Math.max(step, 1), STEPS.length) - 1]);
  haptic('tap');
}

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

/** What every button does when pressed: a soft click you can hear and feel. */
export function tapFeedback(sound = true): void {
  if (sound) playSound('tap');
  haptic('tap');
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

/** Sounds only some games make. */
const OWN_SOUNDS: Record<GameId, SoundName[]> = {
  'color-match': ['pop'],
  stroop: ['splash'],
  'math-rush': ['tap'],
  'color-math': ['splash'],
  'number-memory': [...STEPS, 'whoosh'],
  'pattern-logic': ['splash'],
  'reaction-rush': [...STEPS, 'whoosh'],
};

/** Warms up the players used during play so the first answer has no delay. */
export function preloadGameSounds(games: readonly GameId[]): void {
  const shared = [...CORRECT_LADDER, 'gentle', 'tick', 'tickLast', 'combo', 'levelUp', 'timeBonus'] as const;
  for (const name of new Set<SoundName>([...shared, ...games.flatMap((id) => OWN_SOUNDS[id])])) {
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
