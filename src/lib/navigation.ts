import { router } from 'expo-router';

import type { Difficulty, GameId, GameMode } from '@/games/types';

export interface StartOptions {
  mode?: GameMode;
  difficulty?: Difficulty;
  /** Skip the intro and go straight to the countdown (used by "Play again"). */
  autostart?: boolean;
  replace?: boolean;
  /** Part of a "My workout" run, so the results screen offers the next game. */
  workout?: boolean;
}

export function openGame(id: GameId, opts: StartOptions = {}) {
  const params: Record<string, string> = { id };
  if (opts.mode) params.mode = opts.mode;
  if (opts.difficulty) params.difficulty = opts.difficulty;
  if (opts.autostart) params.autostart = '1';
  if (opts.workout) params.workout = '1';
  const href = { pathname: '/game/[id]' as const, params: params as { id: string } };
  if (opts.replace) router.replace(href);
  else router.push(href);
}

/** Returns to the tabs, popping any game/results screens. */
export function goHome() {
  if (router.canGoBack()) router.back();
  else router.replace('/home');
}
