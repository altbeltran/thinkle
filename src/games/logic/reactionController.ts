import type { Difficulty, Rng } from '../types';
import { planReactionRound, reactionBonus, type ReactionOutcome, type ReactionPlan } from './reaction';

export type ReactionPhase = 'waiting' | 'go' | 'result';

export interface ReactionView {
  phase: ReactionPhase;
  plan: ReactionPlan | null;
  message: string;
  /** Stars already caught in this sky. */
  caught: number[];
  /** Stars that faded away before they were caught. */
  gone: number[];
}

export interface ReactionControllerOptions {
  difficulty: Difficulty;
  practice: boolean;
  rng: Rng;
  /** Successful answers so far this round; stars speed up as it grows. */
  progress?: () => number;
  onView: (view: ReactionView) => void;
  onAnswer: (success: boolean, extra?: { reactionMs: number; bonus: number }) => void;
  now?: () => number;
  setTimer?: (fn: () => void, ms: number) => unknown;
  clearTimer?: (id: unknown) => void;
}

export const REACTION_MESSAGES: Record<ReactionOutcome | 'waiting' | 'go', string> = {
  waiting: 'Wait for the star…',
  go: 'Tap the star!',
  hit: 'Zoom!',
  missed: 'Too quick for me! Next one…',
  'decoy-tapped': 'That was a sleepy cloud — stars only!',
  'decoy-avoided': 'Nice patience — you skipped the cloud!',
};

/** Shown while the next sky loads, the first time a new sky level is reached. */
export const SKY_LEVEL_MESSAGES: Record<number, string> = {
  2: 'Clouds rolling in — stars only!',
  3: 'Double stars! Catch them both!',
  4: 'Whoa, the sky got bigger! Three stars!',
  5: 'Four stars — and they fade fast!',
  6: 'Mega sky! Watch out for clouds!',
  7: 'Galaxy storm! Five stars at once!',
};

/**
 * Runs Star Snap rounds outside React: schedules stars, measures reaction
 * time from timestamps, accepts exactly one result per star and cleans up all
 * timers on dispose (e.g. when the game is paused or closed).
 */
export function createReactionController(opts: ReactionControllerOptions) {
  const now = opts.now ?? (() => Date.now());
  const setTimer = opts.setTimer ?? ((fn: () => void, ms: number) => setTimeout(fn, ms));
  const clearTimer = opts.clearTimer ?? ((id: unknown) => clearTimeout(id as ReturnType<typeof setTimeout>));

  let timers: unknown[] = [];
  let plan: ReactionPlan | null = null;
  let caught: number[] = [];
  let gone: number[] = [];
  let shownAt = 0;
  let live = false; // a sky is on screen and unresolved
  let disposed = false;
  let reachedLevel = 1;

  const clearAll = () => {
    timers.forEach(clearTimer);
    timers = [];
  };
  const later = (fn: () => void, ms: number) => {
    timers.push(setTimer(fn, ms));
  };
  const show = (phase: ReactionPhase, message: string) =>
    opts.onView({ phase, plan, message, caught: [...caught], gone: [...gone] });
  const starsLeft = () => (plan ? plan.stars.length - caught.length - gone.length : 0);

  /** Ends the current sky and schedules the next one. */
  function finish(success: boolean, message: string) {
    live = false;
    clearAll();
    show('result', message);
    later(next, success ? 600 : 1100);
  }

  /** An all-cloud sky that was left alone: well waited! */
  function cloudsPassed() {
    if (!live || disposed || !plan) return;
    opts.onAnswer(true, undefined);
    finish(true, REACTION_MESSAGES['decoy-avoided']);
  }

  /** Ends the sky once every star is caught or gone. */
  function settleIfDone() {
    if (!plan || starsLeft() > 0) return false;
    if (gone.length === 0) {
      return false; // all caught — the tap handler celebrates
    }
    // One gentle miss for the sky, however many stars got away.
    opts.onAnswer(false, undefined);
    finish(
      false,
      caught.length > 0
        ? `So close — ${gone.length} got away! Next one…`
        : plan.stars.length > 1
          ? 'They faded away! Next one…'
          : REACTION_MESSAGES.missed,
    );
    return true;
  }

  /** A star's own timer ran out before it was caught. */
  function vanish(cell: number) {
    if (!live || disposed || !plan || caught.includes(cell) || gone.includes(cell)) return;
    gone = [...gone, cell];
    if (settleIfDone()) return;
    show('go', starsLeft() === 1 ? 'One got away — catch the last one!' : `One got away — ${starsLeft()} left!`);
  }

  function next() {
    if (disposed) return;
    clearAll();
    const p = planReactionRound(opts.difficulty, opts.rng, opts.practice, plan?.cell, opts.progress?.() ?? 0);
    const levelUp = p.skyLevel > reachedLevel;
    reachedLevel = Math.max(reachedLevel, p.skyLevel);
    plan = p;
    caught = [];
    gone = [];
    live = false;
    const many = p.stars.length > 1;
    show(
      'waiting',
      levelUp
        ? (SKY_LEVEL_MESSAGES[p.skyLevel] ?? REACTION_MESSAGES.waiting)
        : many
          ? 'Wait for the stars…'
          : REACTION_MESSAGES.waiting,
    );
    // A new sky level gets a moment longer so the message can be read.
    later(
      () => {
        shownAt = now();
        live = true;
        show('go', many ? `Tap all ${p.stars.length} stars!` : REACTION_MESSAGES.go);
        if (p.stars.length === 0) later(cloudsPassed, p.windowMs);
        // Each star fades on its own timer, so in busy skies they vanish one by one.
        p.stars.forEach((cell, i) => later(() => vanish(cell), p.starLifeMs[i]));
      },
      p.delayMs + (levelUp ? 700 : 0),
    );
  }

  return {
    start: next,
    /** Early taps and taps on empty tiles are ignored — no penalty. */
    tap(cell: number) {
      if (!live || disposed || !plan) return;
      if (plan.clouds.includes(cell)) {
        opts.onAnswer(false, undefined);
        finish(false, REACTION_MESSAGES['decoy-tapped']);
        return;
      }
      if (!plan.stars.includes(cell) || caught.includes(cell) || gone.includes(cell)) return;
      const reactionMs = Math.max(0, now() - shownAt);
      caught = [...caught, cell];
      opts.onAnswer(true, { reactionMs, bonus: reactionBonus(reactionMs, plan.windowMs) });
      const left = starsLeft();
      if (left > 0) {
        show('go', left === 1 ? 'One more!' : `${left} more!`);
        return;
      }
      if (settleIfDone()) return; // some faded before you got the last one
      finish(
        true,
        plan.stars.length > 1
          ? `All ${plan.stars.length} stars! ${REACTION_MESSAGES.hit}`
          : `${reactionMs} ms — ${REACTION_MESSAGES.hit}`,
      );
    },
    dispose() {
      disposed = true;
      live = false;
      clearAll();
    },
  };
}

export type ReactionController = ReturnType<typeof createReactionController>;
