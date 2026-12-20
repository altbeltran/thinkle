import type { Hue } from '@/theme/tokens';
import type { GameId, SessionResult } from '@/games/types';

export type AchievementIcon =
  | 'sparkles'
  | 'rocket'
  | 'medal'
  | 'target'
  | 'flame'
  | 'zap'
  | 'compass'
  | 'calendar'
  | 'brain'
  | 'crown'
  | 'leaf'
  | 'calculator'
  | 'star'
  | 'trophy';

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  icon: AchievementIcon;
  hue: Hue;
}

export interface AchievementContext {
  totalGames: number;
  gamesTried: GameId[];
  level: number;
  dayStreak: number;
  workoutsCompleted: number;
  challengesCompleted: number;
  result: SessionResult;
}

interface AchievementRule extends AchievementDef {
  test: (ctx: AchievementContext) => boolean;
}

const RULES: AchievementRule[] = [
  {
    id: 'first-game',
    title: 'First Steps',
    description: 'Finish your first game',
    icon: 'sparkles',
    hue: 'lavender',
    test: (c) => c.totalGames >= 1,
  },
  {
    id: 'games-10',
    title: 'Warming Up',
    description: 'Finish 10 games',
    icon: 'rocket',
    hue: 'sky',
    test: (c) => c.totalGames >= 10,
  },
  {
    id: 'games-50',
    title: 'Brain Athlete',
    description: 'Finish 50 games',
    icon: 'medal',
    hue: 'sunshine',
    test: (c) => c.totalGames >= 50,
  },
  {
    id: 'explorer',
    title: 'Explorer',
    description: 'Try all 7 games',
    icon: 'compass',
    hue: 'mint',
    test: (c) => c.gamesTried.length >= 7,
  },
  {
    id: 'perfect',
    title: 'Bullseye',
    description: '100% accuracy with 10+ answers',
    icon: 'target',
    hue: 'coral',
    test: (c) => c.result.attempts >= 10 && c.result.correct === c.result.attempts,
  },
  {
    id: 'streak-10',
    title: 'On a Roll',
    description: '10 right answers in a row',
    icon: 'flame',
    hue: 'peach',
    test: (c) => c.result.bestStreak >= 10,
  },
  {
    id: 'streak-25',
    title: 'Unstoppable',
    description: '25 right answers in a row',
    icon: 'zap',
    hue: 'grape',
    test: (c) => c.result.bestStreak >= 25,
  },
  {
    id: 'math-30',
    title: 'Number Cruncher',
    description: '30 right in one Sum Sprint round',
    icon: 'calculator',
    hue: 'sky',
    test: (c) => c.result.gameId === 'math-rush' && c.result.correct >= 30,
  },
  {
    id: 'memory-8',
    title: 'Elephant Memory',
    description: 'Remember an 8-digit number',
    icon: 'brain',
    hue: 'mint',
    test: (c) => (c.result.longestSequence ?? 0) >= 8,
  },
  {
    id: 'reaction-350',
    // Id kept from the old speed badge so anyone who earned it keeps it.
    title: 'Star Gazer',
    description: 'Remember a 6-star pattern in Star Snap',
    icon: 'zap',
    hue: 'peach',
    test: (c) => c.result.gameId === 'reaction-rush' && (c.result.longestSequence ?? 0) >= 6,
  },
  {
    // Kept the old 'practice' id so anyone who earned the old badge keeps it.
    id: 'practice',
    title: 'Brave Brain',
    description: 'Finish a Rush on Hard',
    icon: 'leaf',
    hue: 'mint',
    test: (c) => c.result.mode === 'rush' && c.result.difficulty === 'hard' && c.result.attempts > 0,
  },
  {
    id: 'workout',
    title: 'Daily Workout',
    description: 'Complete a daily brain workout',
    icon: 'calendar',
    hue: 'lavender',
    test: (c) => c.workoutsCompleted >= 1,
  },
  {
    id: 'challenge',
    title: 'Challenge Champ',
    description: 'Complete a daily challenge',
    icon: 'star',
    hue: 'sunshine',
    test: (c) => c.challengesCompleted >= 1,
  },
  {
    id: 'days-3',
    title: 'Happy Habit',
    description: 'Play on 3 days in a row',
    icon: 'calendar',
    hue: 'coral',
    test: (c) => c.dayStreak >= 3,
  },
  {
    id: 'level-5',
    title: 'Level 5',
    description: 'Reach level 5',
    icon: 'trophy',
    hue: 'grape',
    test: (c) => c.level >= 5,
  },
  {
    id: 'level-10',
    title: 'Mind Wizard',
    description: 'Reach level 10',
    icon: 'crown',
    hue: 'sunshine',
    test: (c) => c.level >= 10,
  },
];

export const ACHIEVEMENTS: readonly AchievementDef[] = RULES.map(({ test: _test, ...def }) => def);

export function getAchievement(id: string): AchievementDef | undefined {
  return ACHIEVEMENTS.find((a) => a.id === id);
}

/** Returns achievements earned by this context that were not already unlocked. */
export function newlyUnlocked(ctx: AchievementContext, alreadyUnlocked: Record<string, number>): AchievementDef[] {
  return RULES.filter((r) => !alreadyUnlocked[r.id] && r.test(ctx)).map(({ test: _test, ...def }) => def);
}
