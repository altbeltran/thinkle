import { describe, expect, it } from '@jest/globals';
import { GAME_COLORS, colorsFor } from '@/games/colors';
import { GAMES, getGame, isGameId } from '@/games/registry';
import { createRng, numericOptions, sample, shuffle } from '@/games/rng';
import type { ChoiceRound, Difficulty } from '@/games/types';
import { generateColorMatchRound } from '@/games/logic/colorMatch';
import { generateColorMathRound } from '@/games/logic/colorMath';
import { MATH_TIERS, generateEquation, generateMathRushRound, mathTier, solve } from '@/games/logic/math';
import {
  MEMORY_MAX_LENGTH,
  MEMORY_START_LENGTH,
  checkSequence,
  chunkDigits,
  generateSequence,
  nextLength,
  showDurationMs,
} from '@/games/logic/numberMemory';
import { buildSequence, generatePatternRound, type PatternKind } from '@/games/logic/patternLogic';
import {
  REACTION_GRID,
  decoyChance,
  isSuccess,
  planReactionRound,
  reactionBonus,
  reactionWindow,
  skyLevel,
} from '@/games/logic/reaction';
import { generateStroopRound, inkLevel } from '@/games/logic/stroop';

const DIFFICULTIES: Difficulty[] = ['easy', 'medium', 'hard'];
const RUNS = 300;

function expectValidChoice(round: ChoiceRound<unknown>) {
  const ids = round.options.map((o) => o.id);
  expect(new Set(ids).size).toBe(ids.length); // no duplicate answers
  expect(ids).toContain(round.correctId);
  for (const o of round.options) expect(o.label.length).toBeGreaterThan(0); // never color-only
}

describe('rng helpers', () => {
  it('is deterministic for a seed', () => {
    const a = createRng(42);
    const b = createRng(42);
    for (let i = 0; i < 10; i++) expect(a()).toBe(b());
  });

  it('shuffles without losing items', () => {
    const rng = createRng(7);
    expect(shuffle(rng, [1, 2, 3, 4, 5]).sort()).toEqual([1, 2, 3, 4, 5]);
    expect(sample(rng, [1, 2, 3], 10)).toHaveLength(3);
  });

  it('builds distinct, non-negative numeric options containing the answer', () => {
    const rng = createRng(3);
    for (let i = 0; i < RUNS; i++) {
      const answer = Math.floor(rng() * 20);
      const opts = numericOptions(rng, answer, 4, 3);
      expect(opts).toHaveLength(4);
      expect(new Set(opts).size).toBe(4);
      expect(opts).toContain(answer);
      expect(opts.every((v) => v >= 0)).toBe(true);
    }
  });
});

describe('registry', () => {
  it('defines all seven games with instructions', () => {
    expect(GAMES).toHaveLength(7);
    for (const g of GAMES) {
      expect(g.howToPlay).toHaveLength(3);
      expect(isGameId(g.id)).toBe(true);
      expect(getGame(g.id)).toBe(g);
    }
    expect(isGameId('nope')).toBe(false);
  });

  it('gives every content color a unique helper symbol', () => {
    expect(new Set(GAME_COLORS.map((c) => c.symbol)).size).toBe(GAME_COLORS.length);
    expect(colorsFor('easy')).toHaveLength(4);
    expect(colorsFor('hard')).toHaveLength(7);
  });
});

describe('Hue Hunt', () => {
  it.each(DIFFICULTIES)('generates valid rounds on %s', (d) => {
    const rng = createRng(11);
    let prev: string | undefined;
    for (let i = 0; i < RUNS; i++) {
      const r = generateColorMatchRound(d, rng, prev);
      expectValidChoice(r);
      expect(r.correctId).toBe(r.prompt.colorKey);
      expect(r.prompt.colorKey).not.toBe(prev); // no immediate repeats
      prev = r.prompt.colorKey;
      const allowed = colorsFor(d).map((c) => c.key);
      expect(r.options.every((o) => allowed.includes(o.id))).toBe(true);
    }
  });

  it('gets harder as the round goes on', () => {
    const rng = createRng(12);
    expect(generateColorMatchRound('easy', rng, undefined, 0).options).toHaveLength(3);
    const later = generateColorMatchRound('easy', rng, undefined, 24);
    expectValidChoice(later);
    expect(later.options.length).toBeGreaterThan(3);
    let names = 0;
    for (let i = 0; i < RUNS; i++) {
      if (generateColorMatchRound('easy', rng, undefined, 0).prompt.variant === 'name') throw new Error('too early');
      if (generateColorMatchRound('easy', rng, undefined, 12).prompt.variant === 'name') names++;
    }
    expect(names).toBeGreaterThan(0);
  });
});

describe('Ink Trick', () => {
  it.each(DIFFICULTIES)('asks for the ink (or word on hard) and offers the trap on %s', (d) => {
    const rng = createRng(5);
    let flips = 0;
    for (let i = 0; i < RUNS; i++) {
      const r = generateStroopRound(d, rng);
      expectValidChoice(r);
      const ids = r.options.map((o) => o.id);
      expect(ids).toContain(r.prompt.wordKey);
      expect(ids).toContain(r.prompt.inkKey);
      expect(r.correctId).toBe(r.prompt.ask === 'ink' ? r.prompt.inkKey : r.prompt.wordKey);
      if (r.prompt.ask === 'word') flips++;
    }
    if (d === 'hard') expect(flips).toBeGreaterThan(0);
    else expect(flips).toBe(0);
  });

  it('brings in the word twist on Medium once the player levels up', () => {
    const rng = createRng(8);
    let flips = 0;
    for (let i = 0; i < RUNS; i++) if (generateStroopRound('medium', rng, 18).prompt.ask === 'word') flips++;
    expect(flips).toBeGreaterThan(0);
  });

  it('climbs ink levels as the player keeps answering right', () => {
    expect([0, 4, 5, 10, 16, 24, 34, 500].map((n) => inkLevel('medium', n))).toEqual([1, 1, 2, 3, 4, 5, 6, 6]);
    expect(inkLevel('hard', 28)).toBe(6);
    expect(inkLevel('easy', 28)).toBeLessThan(6);
  });

  it('adds sneaky dots, paint, two words and an extra option at high ink levels', () => {
    const rng = createRng(21);
    const seen = { paint: 0, paintAsk: 0, double: 0, word: 0 };
    for (let i = 0; i < RUNS; i++) {
      const r = generateStroopRound('hard', rng, 100);
      expectValidChoice(r);
      const p = r.prompt;
      expect(p.level).toBe(6);
      expect(r.options).toHaveLength(5);
      // Every dot lies about its own option.
      for (const o of r.options) expect(p.sneakyDots![o.id]).not.toBe(o.id);
      const expected = p.ask === 'paint' ? p.paintKey : p.ask === 'ink' ? p.inkKey : p.wordKey;
      expect(r.correctId).toBe(expected);
      if (p.paintKey) {
        seen.paint++;
        expect(p.paintKey).not.toBe(p.inkKey);
        expect(p.other).toBeUndefined();
      }
      if (p.ask === 'paint') seen.paintAsk++;
      if (p.ask === 'word') seen.word++;
      if (p.other) {
        seen.double++;
        expect(['top', 'bottom']).toContain(p.target);
        expect(p.other.wordKey).not.toBe(p.wordKey);
        expect(p.ask).not.toBe('paint');
      }
    }
    expect(seen.paint).toBeGreaterThan(0);
    expect(seen.paintAsk).toBeGreaterThan(0);
    expect(seen.double).toBeGreaterThan(0);
    expect(seen.word).toBeGreaterThan(0);
  });

  it('keeps level 1 classic: no dots, paint or second word', () => {
    const rng = createRng(22);
    for (let i = 0; i < RUNS; i++) {
      const p = generateStroopRound('medium', rng, 0).prompt;
      expect(p.sneakyDots).toBeUndefined();
      expect(p.paintKey).toBeUndefined();
      expect(p.other).toBeUndefined();
    }
    // Flips arrive on Easy from level 3.
    let flips = 0;
    for (let i = 0; i < RUNS; i++) if (generateStroopRound('easy', rng, 12).prompt.ask === 'word') flips++;
    expect(flips).toBeGreaterThan(0);
  });

  it('adds an option on Easy from level 2', () => {
    const rng = createRng(9);
    expect(generateStroopRound('easy', rng, 0).options).toHaveLength(3);
    expect(generateStroopRound('easy', rng, 6).options).toHaveLength(4);
  });
});

describe('Sum Sprint', () => {
  it('produces whole, non-negative answers on every tier', () => {
    const rng = createRng(9);
    for (let tier = 0; tier < MATH_TIERS.length; tier++) {
      for (let i = 0; i < RUNS; i++) {
        const eq = generateEquation(tier, rng);
        expect(Number.isInteger(eq.answer)).toBe(true);
        expect(eq.answer).toBeGreaterThanOrEqual(0);
        expect(solve(eq.a, eq.op, eq.b)).toBe(eq.answer);
        expect(MATH_TIERS[tier].ops).toContain(eq.op);
      }
    }
  });

  it('uses all four operations at higher tiers', () => {
    const rng = createRng(1);
    const ops = new Set<string>();
    for (let i = 0; i < RUNS; i++) ops.add(generateEquation(4, rng).op);
    expect([...ops].sort()).toEqual(['+', '×', '÷', '−'].sort());
  });

  it('gets harder as the player answers correctly', () => {
    expect(mathTier('easy', 0)).toBe(0);
    expect(mathTier('easy', 12)).toBe(2);
    expect(mathTier('hard', 100)).toBe(5);
  });

  it.each(DIFFICULTIES)('generates four valid options on %s', (d) => {
    const rng = createRng(21);
    for (let i = 0; i < RUNS; i++) {
      const r = generateMathRushRound(d, i % 20, rng);
      expectValidChoice(r);
      expect(r.options).toHaveLength(4);
      expect(r.correctId).toBe(String(r.prompt.equation.answer));
    }
  });
});

describe('Rainbow Math', () => {
  it.each(DIFFICULTIES)('targets one colored equation and includes trap answers on %s', (d) => {
    const rng = createRng(33);
    for (let i = 0; i < RUNS; i++) {
      const r = generateColorMathRound(d, i % 15, rng);
      expectValidChoice(r);
      expect(r.options).toHaveLength(4);
      const target = r.prompt.equations.find((e) => e.colorKey === r.prompt.targetColorKey);
      expect(target).toBeDefined();
      expect(r.correctId).toBe(String(target!.answer));
      const colorKeys = r.prompt.equations.map((e) => e.colorKey);
      expect(new Set(colorKeys).size).toBe(colorKeys.length);
      const ids = r.options.map((o) => o.id);
      for (const e of r.prompt.equations) expect(ids).toContain(String(e.answer));
    }
  });
});

describe('Digit Vault', () => {
  it('generates sequences of the requested length without triple repeats', () => {
    const rng = createRng(8);
    for (let len = 3; len <= MEMORY_MAX_LENGTH; len++) {
      for (let i = 0; i < 50; i++) {
        const s = generateSequence(len, rng);
        expect(s).toMatch(new RegExp(`^\\d{${len}}$`));
        expect(s).not.toMatch(/(\d)\1\1/);
      }
    }
  });

  it('grows on success and gently shrinks on a miss, never below the start', () => {
    expect(nextLength(4, true, 'medium')).toBe(5);
    expect(nextLength(6, false, 'medium')).toBe(5);
    expect(nextLength(MEMORY_START_LENGTH.medium, false, 'medium')).toBe(MEMORY_START_LENGTH.medium);
    expect(nextLength(MEMORY_MAX_LENGTH, true, 'hard')).toBe(MEMORY_MAX_LENGTH);
  });

  it('checks answers exactly and gives practice more viewing time', () => {
    expect(checkSequence('1234', '1234')).toBe(true);
    expect(checkSequence(' 1234 ', '1234')).toBe(true);
    expect(checkSequence('1243', '1234')).toBe(false);
    expect(showDurationMs(5, 'easy')).toBeGreaterThan(showDurationMs(5, 'hard'));
    expect(showDurationMs(5, 'medium', true)).toBeGreaterThan(showDurationMs(5, 'medium'));
  });
});

describe('Pattern Path', () => {
  const kinds: PatternKind[] = ['add', 'subtract', 'multiply', 'alternate', 'growing', 'squares', 'fibonacci'];

  it.each(kinds)('builds a consistent %s sequence', (kind) => {
    const rng = createRng(4);
    for (let i = 0; i < 100; i++) {
      const { values, rule } = buildSequence(kind, 6, rng);
      expect(values).toHaveLength(6);
      expect(rule.length).toBeGreaterThan(0);
      expect(values.every((v) => Number.isInteger(v) && v > 0)).toBe(true);
      if (kind === 'add') expect(values[2] - values[1]).toBe(values[1] - values[0]);
      if (kind === 'fibonacci') expect(values[4]).toBe(values[3] + values[2]);
      if (kind === 'squares') expect(Math.sqrt(values[3]) % 1).toBe(0);
    }
  });

  it.each(DIFFICULTIES)('hides exactly one number and offers it on %s', (d) => {
    const rng = createRng(12);
    for (let i = 0; i < RUNS; i++) {
      const r = generatePatternRound(d, i % 12, rng);
      expectValidChoice(r);
      expect(r.prompt.items.filter((x) => x === null)).toHaveLength(1);
      expect(r.prompt.items[r.prompt.missingIndex]).toBeNull();
      if (d === 'easy') expect(r.prompt.missingIndex).toBe(r.prompt.items.length - 1);
    }
  });
});

describe('Star Snap', () => {
  it('plans rounds inside the grid with sensible timings', () => {
    const rng = createRng(2);
    let prev: number | undefined;
    for (let i = 0; i < RUNS; i++) {
      const p = planReactionRound('hard', rng, false, prev);
      expect(p.cell).toBeGreaterThanOrEqual(0);
      expect(p.cell).toBeLessThan(REACTION_GRID);
      expect(p.cell).not.toBe(prev);
      expect(p.delayMs).toBeGreaterThanOrEqual(450);
      expect(p.delayMs).toBeLessThanOrEqual(1600);
      prev = p.cell;
    }
  });

  it('never shows decoys on easy and gives practice a long window', () => {
    const rng = createRng(6);
    for (let i = 0; i < RUNS; i++) expect(planReactionRound('easy', rng).isDecoy).toBe(false);
    expect(planReactionRound('hard', rng, true).windowMs).toBeGreaterThan(planReactionRound('hard', rng).windowMs);
  });

  it('speeds up and adds clouds as the player levels up', () => {
    expect(reactionWindow('medium', false, 0)).toBe(1300);
    expect(reactionWindow('medium', false, 10)).toBeLessThan(1300);
    expect(reactionWindow('medium', false, 1000)).toBe(Math.round(1300 * 0.6));
    expect(reactionWindow('medium', true, 1000)).toBe(reactionWindow('easy', true, 0));
    expect(decoyChance('easy', 0)).toBe(0);
    expect(decoyChance('easy', 10)).toBeGreaterThan(0);
    expect(decoyChance('hard', 1000)).toBeLessThanOrEqual(0.4);
  });

  it('climbs sky levels the longer you keep catching stars', () => {
    expect([0, 5, 6, 13, 22, 34, 48, 64, 500].map((n) => skyLevel('medium', n))).toEqual([1, 1, 2, 3, 4, 5, 6, 7, 7]);
    expect(skyLevel('hard', 54)).toBe(7);
    expect(skyLevel('easy', 54)).toBeLessThan(7);
  });

  it('fills high skies with more stars, clouds and a bigger grid', () => {
    const rng = createRng(11);
    for (let i = 0; i < RUNS; i++) {
      const p = planReactionRound('hard', rng, false, undefined, 200);
      expect(p.skyLevel).toBe(7);
      expect(p.columns).toBe(5);
      expect(p.fog).toBe(2);
      const cells = [...p.stars, ...p.clouds];
      expect(new Set(cells).size).toBe(cells.length);
      cells.forEach((c) => expect(c).toBeLessThan(25));
      if (!p.isDecoy) {
        expect(p.stars).toHaveLength(5);
        expect(p.clouds.length).toBeGreaterThanOrEqual(8);
        // Five stars get more time than one, but each fades on its own clock:
        // they all differ and the last one fades exactly when the sky ends.
        expect(p.windowMs).toBeGreaterThan(reactionWindow('hard', false, 200) * 2);
        expect(new Set(p.starLifeMs).size).toBe(5);
        expect(Math.max(...p.starLifeMs)).toBe(p.windowMs);
        expect(Math.min(...p.starLifeMs)).toBeLessThan(p.windowMs * 0.7);
      }
    }
    // Higher skies fade stars faster: a lone star at the top level gets less time than at the start.
    const top = planReactionRound('medium', createRng(3), false, undefined, 30);
    const start = planReactionRound('medium', createRng(3), false, undefined, 0);
    expect(top.skyLevel).toBeGreaterThan(start.skyLevel);
    expect(top.windowMs / top.stars.length).toBeLessThan(start.windowMs);
    const easyRng = createRng(12);
    for (let i = 0; i < RUNS; i++) {
      expect(planReactionRound('easy', easyRng, false, undefined, 200).isDecoy).toBe(false);
    }
  });

  it('rewards faster taps and treats avoided decoys as success', () => {
    expect(reactionBonus(200, 1300)).toBeGreaterThan(reactionBonus(900, 1300));
    expect(reactionBonus(5000, 1300)).toBe(0);
    expect(reactionBonus(0, 5000)).toBe(25);
    expect(isSuccess('hit')).toBe(true);
    expect(isSuccess('decoy-avoided')).toBe(true);
    expect(isSuccess('missed')).toBe(false);
    expect(isSuccess('decoy-tapped')).toBe(false);
  });
});

describe('Digit Vault chunks', () => {
  it('groups digits in threes without leaving a lone digit', () => {
    expect(chunkDigits('')).toEqual([]);
    expect(chunkDigits('123')).toEqual(['123']);
    expect(chunkDigits('1234')).toEqual(['12', '34']);
    expect(chunkDigits('12345')).toEqual(['123', '45']);
    expect(chunkDigits('1234567')).toEqual(['123', '45', '67']);
    expect(chunkDigits('123456789012')).toEqual(['123', '456', '789', '012']);
    for (let n = 1; n <= 12; n++) {
      const s = '7'.repeat(n);
      const parts = chunkDigits(s);
      expect(parts.join('')).toBe(s);
      expect(parts.every((p) => p.length >= 2 || n === 1)).toBe(true);
    }
  });
});
