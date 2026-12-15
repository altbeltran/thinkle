import { describe, expect, it, jest } from '@jest/globals';

import { createRng } from '@/games/rng';
import { createReactionController, type ReactionView } from '@/games/logic/reactionController';

function setup(difficulty: 'easy' | 'medium' | 'hard' = 'easy', seed = 1, progress?: () => number) {
  let clock = 0;
  const queue: { at: number; fn: () => void; id: number }[] = [];
  let nextId = 1;
  const views: ReactionView[] = [];
  const answers: { success: boolean; extra?: { reactionMs: number; bonus: number } }[] = [];
  const c = createReactionController({
    difficulty,
    practice: false,
    rng: createRng(seed),
    progress,
    onView: (v) => views.push(v),
    onAnswer: (success, extra) => answers.push({ success, extra }),
    now: () => clock,
    setTimer: (fn, ms) => {
      const id = nextId++;
      queue.push({ at: clock + ms, fn, id });
      return id;
    },
    clearTimer: (id) => {
      const i = queue.findIndex((t) => t.id === id);
      if (i >= 0) queue.splice(i, 1);
    },
  });
  const advance = (ms: number) => {
    const target = clock + ms;
    for (;;) {
      queue.sort((a, b) => a.at - b.at);
      const t = queue[0];
      if (!t || t.at > target) break;
      queue.shift();
      clock = t.at;
      t.fn();
    }
    clock = target;
  };
  const last = () => views[views.length - 1];
  return { c, views, answers, advance, last, pending: () => queue.length };
}

describe('Star Snap controller', () => {
  it('shows a star after the delay and scores a hit with reaction time', () => {
    const { c, answers, advance, last } = setup();
    c.start();
    expect(last().phase).toBe('waiting');
    advance(last().plan!.delayMs);
    expect(last().phase).toBe('go');
    const cell = last().plan!.cell;
    advance(250);
    c.tap(cell);
    expect(answers).toHaveLength(1);
    expect(answers[0].success).toBe(true);
    expect(answers[0].extra!.reactionMs).toBe(250);
    expect(answers[0].extra!.bonus).toBeGreaterThan(0);
    expect(last().phase).toBe('result');
  });

  it('ignores early taps, wrong tiles and double taps', () => {
    const { c, answers, advance, last } = setup();
    c.start();
    c.tap(last().plan!.cell); // before the star shows
    expect(answers).toHaveLength(0);
    advance(1600);
    const cell = last().plan!.cell;
    c.tap((cell + 1) % 9);
    expect(answers).toHaveLength(0);
    c.tap(cell);
    c.tap(cell);
    expect(answers).toHaveLength(1);
  });

  it('counts a missed star gently and moves on', () => {
    const { c, answers, advance, last } = setup();
    c.start();
    const plan = last().plan!;
    advance(plan.delayMs + plan.windowMs);
    expect(answers).toEqual([{ success: false, extra: undefined }]);
    expect(last().message).toMatch(/Next one/);
    advance(1100);
    expect(last().phase).toBe('waiting');
  });

  it('rewards leaving a cloud alone on hard', () => {
    // Find a seed whose first round is a decoy.
    for (let seed = 1; seed < 200; seed++) {
      const s = setup('hard', seed);
      s.c.start();
      if (!s.last().plan!.isDecoy) continue;
      s.advance(1600 + 1000);
      expect(s.answers[0].success).toBe(true);
      return;
    }
    throw new Error('no decoy seed found');
  });

  it('clears every timer on dispose', () => {
    const { c, advance, answers, pending } = setup();
    c.start();
    advance(1600);
    c.dispose();
    expect(pending()).toBe(0);
    advance(10_000);
    expect(answers).toHaveLength(0);
  });

  it('works with real timers too', () => {
    jest.useFakeTimers();
    const onAnswer = jest.fn();
    const c = createReactionController({
      difficulty: 'easy',
      practice: false,
      rng: createRng(4),
      onView: () => {},
      onAnswer,
    });
    c.start();
    jest.advanceTimersByTime(5000);
    expect(onAnswer).toHaveBeenCalledWith(false, undefined);
    c.dispose();
    jest.useRealTimers();
  });

  it('lets you catch every star in a galaxy-storm sky', () => {
    for (let seed = 1; seed < 200; seed++) {
      const s = setup('medium', seed, () => 100);
      s.c.start();
      const plan = s.last().plan!;
      if (plan.stars.length < 5) continue;
      expect(plan.columns).toBe(5);
      s.advance(plan.delayMs + 700); // first sky at a new level waits a little longer
      expect(s.last().phase).toBe('go');
      s.c.tap(plan.stars[0]);
      expect(s.last().message).toBe('4 more!');
      s.c.tap(plan.stars[0]); // same star twice counts once
      for (const cell of plan.stars.slice(1, 4)) s.c.tap(cell);
      expect(s.last().message).toBe('One more!');
      s.c.tap(plan.stars[4]);
      expect(s.answers.map((a) => a.success)).toEqual([true, true, true, true, true]);
      expect(s.last().phase).toBe('result');
      expect(s.last().message).toMatch(/All 5 stars/);
      return;
    }
    throw new Error('no five-star seed found');
  });

  it('fades stars one by one, and the sky ends once they are all caught or gone', () => {
    for (let seed = 1; seed < 200; seed++) {
      const s = setup('medium', seed, () => 100);
      s.c.start();
      const plan = s.last().plan!;
      if (plan.stars.length < 5) continue;
      s.advance(plan.delayMs + 700);
      const order = plan.stars.map((cell, i) => ({ cell, life: plan.starLifeMs[i] })).sort((a, b) => a.life - b.life);
      // Let the first star fade, then catch the rest.
      s.advance(order[0].life);
      expect(s.last().gone).toEqual([order[0].cell]);
      expect(s.last().message).toMatch(/One got away — 4 left/);
      s.c.tap(order[0].cell); // a faded star can't be caught any more
      expect(s.answers).toHaveLength(0);
      for (const { cell } of order.slice(1)) s.c.tap(cell);
      expect(s.answers.map((a) => a.success)).toEqual([true, true, true, true, false]);
      expect(s.last().message).toMatch(/1 got away/);
      return;
    }
    throw new Error('no five-star seed found');
  });

  it('ends the sky on a cloud tap, and counts leftover stars as one gentle miss', () => {
    for (let seed = 1; seed < 200; seed++) {
      const s = setup('medium', seed, () => 100);
      s.c.start();
      const plan = s.last().plan!;
      if (plan.stars.length < 2 || plan.clouds.length === 0) continue;
      s.advance(plan.delayMs + 700);
      s.c.tap(plan.clouds[0]);
      expect(s.answers).toEqual([{ success: false, extra: undefined }]);
      expect(s.last().message).toMatch(/sleepy cloud/);

      s.advance(1100);
      const next = s.last().plan!;
      s.advance(next.delayMs);
      if (next.stars.length >= 2) {
        s.c.tap(next.stars[0]);
        s.advance(next.windowMs);
        expect(s.answers.slice(1).map((a) => a.success)).toEqual([true, false]);
        expect(s.last().message).toMatch(/got away/);
      }
      return;
    }
    throw new Error('no suitable seed found');
  });

  it('announces a new sky level once', () => {
    let progress = 0;
    const s = setup('medium', 3, () => progress);
    s.c.start();
    expect(s.last().plan!.skyLevel).toBe(1);
    progress = 6;
    s.advance(10_000);
    const announced = s.views.filter((v) => v.message === 'Clouds rolling in — stars only!');
    expect(announced).toHaveLength(1);
  });
});
