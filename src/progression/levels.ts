/** Friendly level titles. Levels after the last title keep the final one. */
export const LEVEL_TITLES = [
  'Curious Spark',
  'Bright Thinker',
  'Puzzle Pal',
  'Quick Mind',
  'Pattern Spotter',
  'Brain Explorer',
  'Logic Leader',
  'Memory Maker',
  'Focus Hero',
  'Mind Wizard',
  'Genius Galaxy',
] as const;

/** Total XP needed to reach `level` (level 1 = 0 XP, 2 = 100, 3 = 300, 4 = 600 …). */
export function xpToReach(level: number): number {
  if (level <= 1) return 0;
  return 50 * (level - 1) * level;
}

export interface LevelInfo {
  level: number;
  title: string;
  /** XP earned inside the current level. */
  intoLevel: number;
  /** XP the current level spans. */
  levelSpan: number;
  /** 0–1 progress toward the next level. */
  progress: number;
  xpToNext: number;
}

export function levelTitle(level: number): string {
  return LEVEL_TITLES[Math.min(level, LEVEL_TITLES.length) - 1];
}

export function levelFromXp(xp: number): LevelInfo {
  const safeXp = Math.max(0, Math.floor(xp));
  let level = 1;
  while (xpToReach(level + 1) <= safeXp) level++;
  const floor = xpToReach(level);
  const ceiling = xpToReach(level + 1);
  const span = ceiling - floor;
  const intoLevel = safeXp - floor;
  return {
    level,
    title: levelTitle(level),
    intoLevel,
    levelSpan: span,
    progress: span === 0 ? 0 : intoLevel / span,
    xpToNext: ceiling - safeXp,
  };
}
