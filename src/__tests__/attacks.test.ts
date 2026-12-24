import { describe, expect, it } from '@jest/globals';

import { RUSH_REFILL_MS, rushRefillMs } from '@/games/rush';
import type { GameId } from '@/games/types';
import { ATTACK_EVERY_MS, ATTACK_MIN_LEFT_MS, attackMs, winBackMs } from '@/story/attacks';
import { ALL_LEVELS, type StoryLevel } from '@/story/chapters';
import { hitFor, phaseGame, starsFor } from '@/story/rules';

const SEQUENCE = { easy: 3, medium: 4, hard: 5 } as const;

/** Roughly how long an answer takes, including the short pause before the next question. */
function answerTimeMs(game: GameId, level: StoryLevel): number {
  const thinking = RUSH_REFILL_MS[game] || rushRefillMs(game, { sequenceLength: SEQUENCE[level.difficulty] });
  return thinking + 700;
}

/** Plays a level: every `missEvery`th answer is wrong. `speed` 1 = a typical player, 2 = twice as slow. */
function play(
  level: StoryLevel,
  { missEvery, speed = 1, attacks = true }: { missEvery: number; speed?: number; attacks?: boolean },
) {
  let left = level.timeMs;
  let damage = 0;
  let streak = 0;
  let game = phaseGame(level, 0);
  let untilAttack = ATTACK_EVERY_MS[game];
  for (let n = 1; ; n++) {
    let think = answerTimeMs(game, level) * speed;
    while (think >= untilAttack) {
      left -= untilAttack;
      think -= untilAttack;
      if (left <= 0) return { won: false, stars: 0 };
      left = Math.max(Math.min(left, ATTACK_MIN_LEFT_MS), left - (attacks ? attackMs(level) : 0));
      untilAttack = ATTACK_EVERY_MS[game];
    }
    left -= think;
    untilAttack -= think;
    if (left <= 0) return { won: false, stars: 0 };
    if (n % missEvery === 0) {
      streak = 0;
      continue;
    }
    streak += 1;
    damage += hitFor(streak);
    if (damage >= level.hp) return { won: true, stars: starsFor(true, left, level.timeMs) };
    if (attacks) left = Math.min(level.timeMs, left + winBackMs(game, SEQUENCE[level.difficulty]));
    if (phaseGame(level, damage) !== game) {
      game = phaseGame(level, damage);
      untilAttack = ATTACK_EVERY_MS[game];
    }
  }
}

describe('fog attacks', () => {
  it('take more time on harder levels and from mini-bosses and the final boss', () => {
    expect(attackMs({ difficulty: 'easy' })).toBe(3_000);
    expect(attackMs({ difficulty: 'medium', boss: 'mini' })).toBe(4_000);
    expect(attackMs({ difficulty: 'hard' })).toBe(4_000);
    expect(attackMs({ difficulty: 'hard', boss: 'final' })).toBe(5_000);
  });

  it('are partly undone by every right answer, more for longer sequences', () => {
    for (const l of ALL_LEVELS) for (const g of l.games) expect(winBackMs(g)).toBeGreaterThan(0);
    expect(winBackMs('number-memory', 6)).toBeGreaterThan(winBackMs('number-memory', 3));
  });

  it('leave every level winnable at a typical pace with a few misses', () => {
    const lost = ALL_LEVELS.filter((l) => !play(l, { missEvery: 7 }).won).map((l) => l.id);
    expect(lost).toEqual([]);
  });

  it('never make a level unwinnable that was winnable without them, for a player who misses one in five', () => {
    const spoiled = ALL_LEVELS.filter(
      (l) => play(l, { missEvery: 5, attacks: false }).won && !play(l, { missEvery: 5 }).won,
    ).map((l) => l.id);
    expect(spoiled).toEqual([]);
  });

  it('leave three stars within reach on every level for a sharp player', () => {
    const short = ALL_LEVELS.filter((l) => play(l, { missEvery: 1000, speed: 0.7 }).stars < 3).map((l) => l.id);
    expect(short).toEqual([]);
  });
});
