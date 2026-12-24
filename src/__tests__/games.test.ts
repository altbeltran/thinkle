import { describe, expect, it } from '@jest/globals';
import { GAME_COLORS, colorsFor } from '@/games/colors';
import { GAMES, getGame, isGameId } from '@/games/registry';
import { createRng, numericOptions, sample, shuffle } from '@/games/rng';
import type { ChoiceRound, Difficulty } from '@/games/types';
import {
  HUE_UNLOCKS,
  MIXES,
  POPPED_ALL,
  generateColorMatchRound,
  hueBonus,
  hueTaps,
  type HueVariant,
} from '@/games/logic/colorMatch';
import { dropsId, generateColorMathRound, rainbowTerms, type RainbowVariant } from '@/games/logic/colorMath';
import {
  GAP,
  MATH_TIERS,
  generateEquation,
  generateLongEquation,
  generateMathRushRound,
  mathRushBonus,
  mathTier,
  solve,
  sprintTerms,
  type Operator,
  type SprintVariant,
} from '@/games/logic/math';
import {
  MEMORY_MAX_LENGTH,
  MEMORY_START_LENGTH,
  chunkDigits,
  generateSequence,
  memoryBonus,
  nextLength,
  pressDigit,
  showDurationMs,
  vaultAnswer,
  vaultLength,
  vaultTwist,
} from '@/games/logic/numberMemory';
import {
  buildSequence,
  generatePatternRound,
  stoneId,
  type PatternKind,
  type PatternVariant,
} from '@/games/logic/patternLogic';
import {
  MAX_SKY_LEVEL,
  SKY_RULES,
  checkTap,
  generateStarRound,
  patternBonus,
  skyLevel,
  turnedCell,
} from '@/games/logic/starPattern';
import { generateStroopRound, inkLevel } from '@/games/logic/stroop';

/** Work a problem's text out left to right (the generator promises this matches the real answer). */
function evalLeftToRight(text: string): number {
  const tokens = text.split(' ');
  let total = Number(tokens[0]);
  for (let i = 1; i < tokens.length; i += 2) total = solve(total, tokens[i] as Operator, Number(tokens[i + 1]));
  return total;
}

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
  it.each(DIFFICULTIES)('has exactly one right answer to every kind of question on %s', (d) => {
    const rng = createRng(11);
    const seen = new Set<HueVariant>();
    let prev: string | undefined;
    for (let i = 0; i < RUNS * 3; i++) {
      const r = generateColorMatchRound(d, rng, prev, i % 40);
      expectValidChoice(r);
      const { variant, colorKey, others, bubbles } = r.prompt;
      seen.add(variant);
      const ids = r.options.map((o) => o.id);
      if (variant === 'swatch' || variant === 'name') {
        expect(r.correctId).toBe(colorKey);
        expect(colorKey).not.toBe(prev); // no immediate repeats
      } else if (variant === 'avoid') {
        // Every other bubble is one Mo said to leave alone.
        expect(ids.filter((id) => !others!.includes(id))).toEqual([r.correctId]);
        expect(others!.length).toBeLessThanOrEqual(3);
        expect(colorKey).toBeUndefined(); // the question never names the answer
      } else if (variant === 'mix') {
        const recipe = MIXES.filter(([a, b]) => others!.includes(a) && others!.includes(b));
        expect(recipe.map((m) => m[2])).toEqual([r.correctId]);
        expect(colorKey).toBeUndefined();
      } else {
        expect(r.correctId).toBe(POPPED_ALL);
        const wanted = bubbles!.filter((b) => b.colorKey === colorKey).length;
        expect(wanted).toBeGreaterThanOrEqual(2);
        expect(bubbles!.length - wanted).toBeGreaterThanOrEqual(2);
        expect(bubbles!.length).toBeLessThanOrEqual(9);
        expect(new Set(bubbles!.map((b) => b.id)).size).toBe(bubbles!.length);
        expect(hueTaps(r.prompt)).toBe(wanted);
      }
      prev = colorKey ?? r.correctId;
    }
    expect([...seen].sort()).toEqual(['all', 'avoid', 'mix', 'name', 'swatch']);
  });

  it('gets harder as the round goes on: more bubbles and new kinds of questions', () => {
    const rng = createRng(12);
    const kinds = (solved: number) => {
      const seen = new Set<string>();
      for (let i = 0; i < RUNS; i++) seen.add(generateColorMatchRound('easy', rng, undefined, solved).prompt.variant);
      return [...seen].sort();
    };
    expect(kinds(0)).toEqual(['name', 'swatch']);
    expect(kinds(6)).toEqual(['all', 'name', 'swatch']);
    expect(kinds(24)).toEqual(Object.keys(HUE_UNLOCKS.easy).sort());
    expect(generateColorMatchRound('easy', rng, undefined, 0).options).toHaveLength(3);
  });

  it('pays more for the trickier questions', () => {
    expect(hueBonus({ variant: 'name', colorKey: 'red' })).toBe(0);
    expect(hueBonus({ variant: 'avoid', others: ['red'] })).toBeGreaterThan(0);
    expect(hueBonus({ variant: 'mix', others: ['red', 'blue'] })).toBeGreaterThan(0);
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

  it('makes problems longer as the round goes on', () => {
    expect(sprintTerms('easy', 0)).toBe(2);
    expect(sprintTerms('easy', 8)).toBe(3);
    expect(sprintTerms('easy', 100)).toBe(4);
    expect(sprintTerms('medium', 6)).toBe(3);
    expect(sprintTerms('hard', 15)).toBe(5);
    expect(sprintTerms('hard', 100)).toBe(5);
    const rng = createRng(4);
    expect(generateMathRushRound('easy', 0, rng).prompt.terms).toBe(2);
    const longest = Array.from({ length: RUNS }, () => generateMathRushRound('hard', 15, rng).prompt.terms);
    expect(Math.max(...longest)).toBe(5);
  });

  it('builds long problems with whole, non-negative answers', () => {
    const rng = createRng(12);
    for (let tier = 0; tier < MATH_TIERS.length; tier++) {
      for (let terms = 3; terms <= 5; terms++) {
        for (let i = 0; i < RUNS; i++) {
          const eq = generateLongEquation(tier, terms, rng);
          expect(eq.terms).toBe(terms);
          expect(eq.text.split(' ')).toHaveLength(terms * 2 - 1);
          expect(evalLeftToRight(eq.text)).toBe(eq.answer);
          expect(Number.isInteger(eq.answer)).toBe(true);
          expect(eq.answer).toBeGreaterThanOrEqual(0);
          // never dips below zero part-way through
          const tokens = eq.text.split(' ');
          let run = Number(tokens[0]);
          for (let k = 1; k < tokens.length; k += 2) {
            run = solve(run, tokens[k] as Operator, Number(tokens[k + 1]));
            expect(run).toBeGreaterThanOrEqual(0);
          }
          // × and ÷ only ever open the problem, so reading order can't change the answer
          for (let k = 3; k < tokens.length; k += 2) expect(['+', '−']).toContain(tokens[k]);
          expect(eq.spoken).not.toMatch(/[+−×÷]/);
        }
      }
    }
  });

  it.each(DIFFICULTIES)('has exactly one right answer to every kind of question on %s', (d) => {
    const rng = createRng(21);
    const seen = new Set<SprintVariant>();
    for (let i = 0; i < RUNS * 3; i++) {
      const r = generateMathRushRound(d, i % 24, rng);
      expectValidChoice(r);
      const { variant, line, tiles, target } = r.prompt;
      seen.add(variant);
      if (variant === 'make') {
        const works = r.options.filter((o) => {
          const [a, b] = o.id.split('-').map(Number);
          return tiles![a] + tiles![b] === target;
        });
        expect(works.map((o) => o.id)).toEqual([r.correctId]);
        expect(r.options).toHaveLength((tiles!.length * (tiles!.length - 1)) / 2);
      } else {
        // Put each answer in the gap: only the right one makes the line true.
        const works = r.options.filter((o) => {
          const [left, right] = line.replace(GAP, o.id).split(' = ');
          return evalLeftToRight(left) === Number(right);
        });
        expect(works.map((o) => o.id)).toEqual([r.correctId]);
        expect(r.options).toHaveLength(4);
      }
    }
    expect([...seen].sort()).toEqual(['make', 'missing', 'sign', 'solve']);
  });

  it('starts every round with an ordinary sum, and pays more for the tricks', () => {
    const rng = createRng(22);
    for (let i = 0; i < 50; i++) expect(generateMathRushRound('hard', 0, rng).prompt.variant).toBe('solve');
    const bonus = (variant: SprintVariant) => mathRushBonus({ tier: 2, terms: 2, variant });
    expect(bonus('make')).toBeGreaterThan(bonus('solve'));
    expect(bonus('missing')).toBeGreaterThan(bonus('solve'));
  });
});

describe('Rainbow Math', () => {
  it('makes each card longer as the round goes on, more gently than Sum Sprint', () => {
    expect(rainbowTerms('easy', 0)).toBe(2);
    expect(rainbowTerms('easy', 10)).toBe(3);
    expect(rainbowTerms('easy', 100)).toBe(3);
    expect(rainbowTerms('hard', 12)).toBe(4);
    const rng = createRng(5);
    let cards = 0;
    for (let i = 0; i < 50; i++) {
      for (const e of generateColorMathRound('medium', 8, rng).prompt.equations ?? []) {
        cards++;
        expect(e.terms).toBe(3);
        expect(evalLeftToRight(e.text)).toBe(e.answer);
      }
    }
    expect(cards).toBeGreaterThan(0);
  });

  it.each(DIFFICULTIES)('has exactly one right answer on cards, codes and jars on %s', (d) => {
    const rng = createRng(33);
    const seen = new Set<RainbowVariant>();
    for (let i = 0; i < RUNS * 2; i++) {
      const r = generateColorMathRound(d, i % 20, rng);
      expectValidChoice(r);
      const { variant, equations, targetColorKey, paints, row, goal, drops } = r.prompt;
      seen.add(variant);
      const ids = r.options.map((o) => o.id);
      const worth = (key: string) => paints!.find((p) => p.colorKey === key)!.value;
      if (variant === 'card') {
        expect(r.options).toHaveLength(4);
        const target = equations!.find((e) => e.colorKey === targetColorKey);
        expect(r.correctId).toBe(String(target!.answer));
        const colorKeys = equations!.map((e) => e.colorKey);
        expect(new Set(colorKeys).size).toBe(colorKeys.length);
        for (const e of equations!) expect(ids).toContain(String(e.answer));
      } else if (variant === 'code') {
        expect(r.options).toHaveLength(4);
        expect(r.correctId).toBe(String(row!.reduce((sum, key) => sum + worth(key), 0)));
        expect(new Set(row).size).toBeGreaterThanOrEqual(2);
      } else {
        const works = ids.filter((id) => id.split('+').reduce((sum, key) => sum + worth(key), 0) === goal);
        expect(works).toEqual([r.correctId]);
        for (const id of ids) expect(id.split('+')).toHaveLength(drops!);
        expect(ids.length).toBeLessThanOrEqual(20);
      }
      if (paints) expect(new Set(paints.map((p) => p.value)).size).toBe(paints.length);
    }
    expect([...seen].sort()).toEqual(['card', 'code', 'jar']);
  });

  it('does not mind the order drops are poured in', () => {
    expect(dropsId(['red', 'blue', 'red'])).toBe(dropsId(['blue', 'red', 'red']));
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

  it('opens lock by lock, forgives one wrong digit, then jams', () => {
    const type = (answer: string, digits: string) => {
      let state = { opened: 0, slips: 0 };
      return [...digits].map((d) => {
        const press = pressDigit(answer, state, d);
        state = press.state;
        return press.result;
      });
    };
    expect(type('472', '472')).toEqual(['click', 'click', 'open']);
    expect(type('472', '4972')).toEqual(['click', 'spare', 'click', 'open']);
    expect(type('472', '499')).toEqual(['click', 'spare', 'jammed']);
  });

  it('brings in codes shown one digit at a time, then backwards ones', () => {
    const rng = createRng(14);
    const seen = (opened: number) => [...new Set(Array.from({ length: 100 }, () => vaultTwist(opened, rng)))].sort();
    expect(seen(0)).toEqual(['plain']);
    expect(seen(2)).toEqual(['flash', 'plain']);
    expect(seen(4)).toEqual(['flash', 'plain', 'reverse']);
    expect(vaultAnswer('4721', 'reverse')).toBe('1274');
    expect(vaultAnswer('4721', 'flash')).toBe('4721');
    expect(vaultLength(6, 'reverse')).toBe(5);
    expect(vaultLength(3, 'reverse')).toBe(3);
    expect(memoryBonus(5, 'reverse')).toBeGreaterThan(memoryBonus(5));
    expect(memoryBonus(5, 'plain', 1)).toBeLessThan(memoryBonus(5));
  });

  it('shows longer sequences on easier settings', () => {
    expect(showDurationMs(5, 'easy')).toBeGreaterThan(showDurationMs(5, 'hard'));
    expect(showDurationMs(7, 'medium')).toBeGreaterThan(showDurationMs(5, 'medium'));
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

  it.each(DIFFICULTIES)('has exactly one right answer on every kind of path on %s', (d) => {
    const rng = createRng(12);
    const seen = new Set<PatternVariant>();
    for (let i = 0; i < RUNS * 2; i++) {
      const r = generatePatternRound(d, i % 12, rng);
      expectValidChoice(r);
      const { variant, items, missingIndex, fix, rule } = r.prompt;
      seen.add(variant);
      expect(rule.length).toBeGreaterThan(0);
      if (variant === 'odd') {
        expect(items).not.toContain(null);
        expect(r.options.map((o) => o.id)).toEqual(items.map((_, k) => stoneId(k)));
        const wrong = items.findIndex((_, k) => stoneId(k) === r.correctId);
        expect(items[wrong]).not.toBe(fix);
        // Putting the right number back never repeats one that is already on the path.
        expect(items).not.toContain(fix);
        expect(wrong).toBeGreaterThan(0);
      } else {
        expect(items.filter((x) => x === null)).toHaveLength(1);
        expect(items[missingIndex!]).toBeNull();
        if (d === 'easy') expect(missingIndex).toBe(items.length - 1);
      }
      if (variant === 'shape') {
        // The path repeats: the same stone as one whole turn earlier.
        const turn = rule.split(',').length - 1;
        expect(items[missingIndex! - turn]).toBe(r.correctId);
        for (const o of r.options) expect(o.label.toLowerCase()).toMatch(/^[a-z]+$/);
      }
    }
    expect([...seen].sort()).toEqual(['gap', 'odd', 'shape']);
  });
});

describe('Star Snap', () => {
  it('places every star and cloud on its own tile', () => {
    const rng = createRng(11);
    for (let solved = 0; solved < 40; solved += 3) {
      for (const d of ['easy', 'medium', 'hard'] as const) {
        const r = generateStarRound(d, solved, rng);
        const all = [...r.stars, ...r.clouds];
        expect(new Set(all).size).toBe(all.length);
        for (const c of all) {
          expect(c).toBeGreaterThanOrEqual(0);
          expect(c).toBeLessThan(r.columns * r.columns);
        }
      }
    }
  });

  it('climbs through all eight skies, faster on harder settings', () => {
    expect(skyLevel('medium', 0)).toBe(1);
    expect(skyLevel('medium', 500)).toBe(MAX_SKY_LEVEL);
    expect(skyLevel('hard', 10)).toBeGreaterThan(skyLevel('easy', 10));
    expect(SKY_RULES).toHaveLength(MAX_SKY_LEVEL);
  });

  it('gets harder: bigger skies, more stars, clouds, order and less time to look', () => {
    const rng = createRng(5);
    const first = generateStarRound('medium', 0, rng);
    const top = generateStarRound('medium', 500, rng);
    expect(first).toMatchObject({ level: 1, columns: 3, ordered: false });
    expect(first.stars).toHaveLength(3);
    expect(top).toMatchObject({ level: 8, columns: 5, ordered: true, fog: 2 });
    expect(top.stars.length).toBeGreaterThan(first.stars.length);
    expect(top.stepMs).toBeLessThan(generateStarRound('medium', 12, rng).stepMs);
    const clouds = generateStarRound('hard', 7, rng); // sky 4 on hard
    expect(clouds.level).toBe(4);
    expect(clouds.clouds.length).toBeGreaterThan(0);
    // Easy is gentler: fewer stars and longer looks at the same sky.
    const easy = generateStarRound('easy', 500, rng);
    const hard = generateStarRound('hard', 500, rng);
    expect(easy.stars.length).toBeLessThan(hard.stars.length);
    expect(easy.stepMs).toBeGreaterThan(hard.stepMs);
  });

  it('checks taps in any order, or in the shown order on ordered skies', () => {
    const base = generateStarRound('medium', 0, createRng(2));
    const [a, b, c] = base.stars;
    const empty = [...Array(9).keys()].find((x) => !base.stars.includes(x))!;
    const free = { ...base, ordered: false };
    expect(checkTap(free, [], c)).toBe('found');
    expect(checkTap(free, [c], c)).toBe('again');
    expect(checkTap(free, [c, a], b)).toBe('complete');
    expect(checkTap(free, [], empty)).toBe('miss');
    const ordered = { ...base, ordered: true };
    expect(checkTap(ordered, [], b)).toBe('miss');
    expect(checkTap(ordered, [], a)).toBe('found');
    expect(checkTap(ordered, [a, b], c)).toBe('complete');
  });

  it('can turn the whole sky, and every tile lands on its own new place', () => {
    const turning = generateStarRound('medium', 14, createRng(3));
    expect(turning).toMatchObject({ level: 6, turns: true, ordered: false });
    expect(generateStarRound('medium', 0, createRng(3)).turns).toBe(false);
    // On a 3 × 3 sky the top left corner goes to the top right, and the middle stays.
    expect(turnedCell(0, 3)).toBe(2);
    expect(turnedCell(4, 3)).toBe(4);
    const all = Array.from({ length: 16 }, (_, c) => turnedCell(c, 4));
    expect(new Set(all).size).toBe(16);
    let cell = 7;
    for (let i = 0; i < 4; i++) cell = turnedCell(cell, 4);
    expect(cell).toBe(7);
  });

  it('pays more for bigger and trickier patterns', () => {
    const rng = createRng(4);
    expect(patternBonus(generateStarRound('hard', 500, rng))).toBeGreaterThan(
      patternBonus(generateStarRound('hard', 0, rng)),
    );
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
