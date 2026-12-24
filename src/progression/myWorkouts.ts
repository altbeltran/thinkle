import { isGameId } from '@/games/registry';
import type { Difficulty, GameId } from '@/games/types';

/** A workout someone built for themselves: a few games played back to back. */
export interface WorkoutStep {
  gameId: GameId;
  difficulty: Difficulty;
}
export interface MyWorkout {
  id: string;
  name: string;
  steps: WorkoutStep[];
}

export const MAX_WORKOUTS = 6;
export const MIN_STEPS = 2;
export const MAX_STEPS = 7;
export const MAX_NAME = 24;

export const DIFFICULTIES: readonly Difficulty[] = ['easy', 'medium', 'hard'];

export function nextDifficulty(d: Difficulty): Difficulty {
  return DIFFICULTIES[(DIFFICULTIES.indexOf(d) + 1) % DIFFICULTIES.length];
}

/** Tidies a workout before saving. Null when it has too few games to be one. */
export function cleanWorkout(w: MyWorkout): MyWorkout | null {
  const steps = w.steps
    .filter((s) => isGameId(s.gameId) && DIFFICULTIES.includes(s.difficulty))
    .slice(0, MAX_STEPS)
    .map(({ gameId, difficulty }) => ({ gameId, difficulty }));
  if (steps.length < MIN_STEPS) return null;
  return { id: w.id, name: w.name.trim().slice(0, MAX_NAME) || 'My workout', steps };
}

/** Adds a new workout, or replaces the one with the same id. */
export function saveWorkout(list: readonly MyWorkout[], w: MyWorkout): MyWorkout[] {
  const clean = cleanWorkout(w);
  if (!clean) return [...list];
  if (list.some((x) => x.id === clean.id)) return list.map((x) => (x.id === clean.id ? clean : x));
  return list.length < MAX_WORKOUTS ? [...list, clean] : [...list];
}
