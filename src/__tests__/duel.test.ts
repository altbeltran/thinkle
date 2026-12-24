import { describe, expect, it } from '@jest/globals';

import {
  DUEL_MAX_POWER,
  DUEL_START_POWER,
  DUEL_TIME_MS,
  GAME_PACE,
  RIVALS,
  duelResult,
  getRival,
  isRivalUnlocked,
  nextRival,
  playerHit,
  push,
  rivalAnswers,
  rivalDelayMs,
  rivalHit,
  rivalSkill,
} from '@/duel/rules';
import { rivalQuestion } from '@/duel/rivalQuestions';
import { GAMES } from '@/games/registry';
import { createRng } from '@/games/rng';
import { isMonsterId } from '@/monsters/catalog';

describe('duel rivals', () => {
  it('get faster and sharper one by one, with real monster art', () => {
    for (let i = 1; i < RIVALS.length; i++) {
      expect(RIVALS[i].thinkMs[1]).toBeLessThan(RIVALS[i - 1].thinkMs[1]);
      expect(RIVALS[i].accuracy).toBeGreaterThan(RIVALS[i - 1].accuracy);
    }
    RIVALS.forEach((r) => expect(isMonsterId(r.monsterId)).toBe(true));
    GAMES.forEach((g) => expect(GAME_PACE[g.id]).toBeGreaterThan(0));
    expect(getRival('smudge')?.name).toBe('Smudge');
    expect(getRival('nope')).toBeUndefined();
  });

  it('show skill bars that grow with each rival, from 1 to 5', () => {
    const skills = RIVALS.map(rivalSkill);
    skills.forEach((s, i) => {
      [s.speed, s.brains].forEach((n) => expect([1, 2, 3, 4, 5]).toContain(n));
      if (i > 0) {
        expect(s.speed).toBeGreaterThanOrEqual(skills[i - 1].speed);
        expect(s.brains).toBeGreaterThanOrEqual(skills[i - 1].brains);
      }
    });
    expect(skills[0].speed + skills[0].brains).toBeLessThan(skills[3].speed + skills[3].brains);
  });

  it('unlock in order', () => {
    expect(isRivalUnlocked('smudge', {})).toBe(true);
    expect(isRivalUnlocked('splash', {})).toBe(false);
    expect(isRivalUnlocked('splash', { smudge: 1 })).toBe(true);
    expect(isRivalUnlocked('jumble', { smudge: 3, splash: 1 })).toBe(false);
    expect(isRivalUnlocked('nope', {})).toBe(false);
    expect(nextRival('smudge')?.id).toBe('splash');
    expect(nextRival('jumble')).toBeNull();
  });

  it('think longer in slower games', () => {
    const rival = RIVALS[1];
    const fixed = () => 0.5;
    expect(rivalDelayMs(rival, 'number-memory', fixed)).toBeGreaterThan(rivalDelayMs(rival, 'math-rush', fixed));
    expect(rivalDelayMs(rival, 'math-rush', () => 0)).toBe(rival.thinkMs[0]);
    expect(rivalAnswers(rival, () => 0.1)).toBe(true);
    expect(rivalAnswers(rival, () => 0.99)).toBe(false);
  });
});

describe('the tug of war', () => {
  it('pushes power and clamps to the bars', () => {
    expect(push(DUEL_START_POWER, 2)).toBe(DUEL_START_POWER + 2);
    expect(push(1, -5)).toBe(0);
    expect(push(DUEL_MAX_POWER - 1, 3)).toBe(DUEL_MAX_POWER);
  });

  it('gives combos to both sides, capped lower for rivals', () => {
    expect(playerHit(1)).toBe(1);
    expect(playerHit(10)).toBe(3);
    expect(rivalHit(1)).toBe(1);
    expect(rivalHit(10)).toBe(2);
  });

  it('ends on an empty bar, or decides on time', () => {
    expect(duelResult(DUEL_MAX_POWER, false)).toBe('win');
    expect(duelResult(0, false)).toBe('lose');
    expect(duelResult(DUEL_START_POWER + 3, false)).toBeNull();
    expect(duelResult(DUEL_START_POWER + 1, true)).toBe('win');
    expect(duelResult(DUEL_START_POWER - 1, true)).toBe('lose');
    expect(duelResult(DUEL_START_POWER, true)).toBe('draw');
  });

  /** Plays a whole duel in Sum Sprint with a player who answers every `playerMs` at `playerAcc`. */
  function simulate(rivalIndex: number, playerMs: number, playerAcc: number, seed: number) {
    const rng = createRng(seed);
    const rival = RIVALS[rivalIndex];
    let power = DUEL_START_POWER;
    let t = 0;
    let nextPlayer = playerMs;
    let nextRivalAt = rivalDelayMs(rival, 'math-rush', rng);
    let ps = 0;
    let rs = 0;
    while (t < DUEL_TIME_MS) {
      if (nextPlayer <= nextRivalAt) {
        t = nextPlayer;
        if (rng() < playerAcc) power = push(power, playerHit(++ps));
        else ps = 0;
        nextPlayer += playerMs;
      } else {
        t = nextRivalAt;
        if (rivalAnswers(rival, rng)) power = push(power, -rivalHit(++rs));
        else rs = 0;
        nextRivalAt += rivalDelayMs(rival, 'math-rush', rng);
      }
      const r = duelResult(power, false);
      if (r) return r;
    }
    return duelResult(power, true);
  }

  const winRate = (rival: number, ms: number, acc: number) => {
    let wins = 0;
    for (let s = 1; s <= 200; s++) if (simulate(rival, ms, acc, s) === 'win') wins++;
    return wins / 200;
  };

  it('lets a new player beat the Rookie, but makes the Champion a real challenge', () => {
    // A beginner: one sum every 2.5 s, 85% right.
    expect(winRate(0, 2500, 0.85)).toBeGreaterThan(0.7);
    expect(winRate(3, 2500, 0.85)).toBeLessThan(0.15);
    // A strong player: one sum every 1.3 s, 95% right, can beat the Champion.
    expect(winRate(3, 1300, 0.95)).toBeGreaterThan(0.4);
  });
});

describe('rival questions (what the bot is shown solving)', () => {
  it('gives every game a real question with a right answer and a believable slip', () => {
    for (const g of GAMES) {
      for (const difficulty of ['easy', 'medium', 'hard'] as const) {
        for (let seed = 1; seed <= 40; seed++) {
          const q = rivalQuestion(g.id, difficulty, seed % 12, createRng(seed * 7 + 1));
          expect(q.prompt.length).toBeGreaterThan(0);
          expect(q.right.text.length).toBeGreaterThan(0);
          expect(q.wrong.text).not.toBe(q.right.text);
          expect(q.spoken.length).toBeGreaterThan(0);
        }
      }
    }
  });

  it('uses the same rules as the player: sums are solved correctly', () => {
    // Sums are read left to right: a × or ÷ only ever comes first.
    const value = (side: string) => {
      const words = side.trim().split(' ');
      return words.slice(1).reduce((total, word, i) => {
        if (i % 2 === 1) return total;
        const n = Number(words[i + 2]);
        return word === '+' ? total + n : word === '−' ? total - n : word === '×' ? total * n : total / n;
      }, Number(words[0]));
    };
    for (let seed = 1; seed <= 200; seed++) {
      const q = rivalQuestion('math-rush', 'medium', seed % 16, createRng(seed));
      const ask = q.prompt[0].text;
      const make = ask.match(/^Make (\d+):/);
      const line = make ? `${q.right.text.replace(' and ', ' + ')} = ${make[1]}` : ask.replace('?', q.right.text);
      const [left, right] = line.split(' = ');
      expect([line, value(left)]).toEqual([line, value(right)]);
    }
  });

  it('is repeatable for the same seed', () => {
    expect(rivalQuestion('pattern-logic', 'hard', 5, createRng(9))).toEqual(
      rivalQuestion('pattern-logic', 'hard', 5, createRng(9)),
    );
  });
});
