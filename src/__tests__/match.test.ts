import { describe, expect, it } from '@jest/globals';

import { DUEL_MAX_POWER, DUEL_START_POWER, DUEL_TIME_MS } from '@/duel/rules';
import { answerPauseMs } from '@/games/pace';
import { createRng } from '@/games/rng';
import type { Difficulty } from '@/games/types';
import {
  LATE_ANSWER_MS,
  MIN_THINK_MS,
  abandon,
  answerMatch,
  createMatch,
  endsAt,
  forfeit,
  resultFor,
  timeUp,
  type Match,
} from '@/match/match';
import { isNameParts, nameText, randomName } from '@/match/names';
import { FRIEND_GAMES, matchQuestions, publicRound, revealFor, toRound } from '@/match/questions';
import { CODE_WORDS, makeRoomCode, parseRoomCode } from '@/match/roomCode';
import { botTug, friendTug, powerFor, pull, tugResult, type Side } from '@/match/tug';

const LEVELS: Difficulty[] = ['easy', 'medium', 'hard'];
const START = 1_000_000;
const newMatch = (over = {}) =>
  createMatch({ game: 'math-rush', difficulty: 'easy', seed: 7, startsAt: START, ...over });

/** Answers the side's current question at the first honest moment, or at `at`. */
function play(match: Match, side: Side, right: boolean, at = match.openAt[side]) {
  const index = match.next[side];
  const round = match.questions(index);
  const id = right ? round.correctId : round.options.find((o) => o.id !== round.correctId)!.id;
  const outcome = answerMatch(match, side, index, id, at);
  if (outcome.kind !== 'scored') throw new Error(`not scored: ${outcome.kind}`);
  return outcome;
}

describe('match questions', () => {
  it('are the same for the same seed, and different for another', () => {
    for (const game of FRIEND_GAMES) {
      for (const level of LEVELS) {
        const list = (seed: number) => {
          const q = matchQuestions(game, level, seed);
          return JSON.stringify(Array.from({ length: 40 }, (_, i) => q(i)));
        };
        expect(list(5)).toBe(list(5));
        expect(list(5)).not.toBe(list(6));
      }
    }
  });

  it('do not depend on the order they are asked for', () => {
    const ahead = matchQuestions('color-match', 'easy', 3);
    const tenth = ahead(10);
    const inOrder = matchQuestions('color-match', 'easy', 3);
    for (let i = 0; i < 10; i++) inOrder(i);
    expect(inOrder(10)).toEqual(tenth);
  });

  it('are sent without anything that names the right answer', () => {
    const allowed: Record<string, string[]> = {
      'math-rush': ['variant', 'line', 'spoken', 'tier', 'terms', 'tiles', 'target'],
      'color-math': [
        ...['variant', 'equations', 'targetColorKey', 'text', 'spoken', 'colorKey'],
        ...['paints', 'value', 'row', 'goal', 'drops'],
      ],
      'pattern-logic': ['variant', 'items', 'missingIndex'],
      'color-match': ['variant', 'colorKey', 'others', 'bubbles', 'id'],
      stroop: ['wordKey', 'inkKey', 'ask', 'level', 'paintKey', 'other', 'target', 'sneakyDots'],
    };
    const keys = (v: unknown): string[] =>
      Array.isArray(v)
        ? v.flatMap(keys)
        : v && typeof v === 'object'
          ? Object.entries(v).flatMap(([k, x]) => [k, ...(k === 'sneakyDots' ? [] : keys(x))])
          : [];
    for (const game of FRIEND_GAMES) {
      const q = matchQuestions(game, 'hard', 11);
      for (let i = 0; i < 60; i++) {
        const sent = publicRound(game, q(i));
        expect(Object.keys(sent).sort()).toEqual(['options', 'prompt']);
        for (const key of keys(sent.prompt)) expect(allowed[game]).toContain(key);
      }
    }
  });

  it('can be put back together after the answer, as the screens expect them', () => {
    const questions = matchQuestions('color-math', 'medium', 2);
    const math = questions([...Array(40).keys()].find((i) => 'equations' in (questions(i).prompt as object))!);
    const before = toRound(publicRound('color-math', math), null);
    expect(before.correctId).toBe('');
    const after = toRound(publicRound('color-math', math), revealFor('color-math', math));
    expect(after.correctId).toBe(math.correctId);
    const cards = (after.prompt as { equations: { answer: number }[]; targetColorKey: string }).equations;
    expect(cards.map((c) => String(c.answer))).toContain(math.correctId);

    const pattern = matchQuestions('pattern-logic', 'medium', 2)(4);
    const shown = toRound(publicRound('pattern-logic', pattern), revealFor('pattern-logic', pattern));
    expect((shown.prompt as { rule: string }).rule).toBe((pattern.prompt as { rule: string }).rule);
  });
});

describe('tug-of-war', () => {
  it('treats two friends the same, and lets people hit harder than bots', () => {
    const streak = (tug: ReturnType<typeof friendTug>, side: Side, n: number) => {
      let hit = 0;
      for (let i = 0; i < n; i++)
        ({ tug, hit } = pull({ ...tug, power: 12 }, side, { correct: true, difficulty: 'easy' }));
      return hit;
    };
    expect(streak(friendTug(), 'a', 10)).toBe(3);
    expect(streak(friendTug(), 'b', 10)).toBe(3);
    expect(streak(botTug(), 'a', 10)).toBe(3);
    expect(streak(botTug(), 'b', 10)).toBe(2);
  });

  it('shows each side its own power and result', () => {
    const { tug } = pull(friendTug(), 'b', { correct: true, difficulty: 'easy' });
    expect(powerFor(tug, 'a')).toBe(DUEL_START_POWER - 1);
    expect(powerFor(tug, 'b')).toBe(DUEL_START_POWER + 1);
    expect(tugResult(tug, 'a', true)).toBe('lose');
    expect(tugResult(tug, 'b', true)).toBe('win');
    expect(tugResult(tug, 'a', false)).toBeNull();
  });
});

describe('match', () => {
  it('scores right and wrong answers and moves on', () => {
    const one = play(newMatch(), 'a', true);
    expect(one.verdict).toMatchObject({ index: 0, correct: true, hit: 1 });
    expect(one.match.next).toEqual({ a: 1, b: 0 });
    const two = play(one.match, 'b', false);
    expect(two.verdict).toMatchObject({ correct: false, hit: 0 });
    expect(two.match.tug.power).toBe(DUEL_START_POWER + 1);
    // The match that went in is never changed.
    expect(one.match.next).toEqual({ a: 1, b: 0 });
  });

  it('ignores answers to other questions, unknown options, and anything after the end', () => {
    const m = newMatch();
    const right = m.questions(0).correctId;
    const at = m.openAt.a;
    expect(answerMatch(m, 'a', 1, m.questions(1).correctId, at).kind).toBe('ignored');
    expect(answerMatch(m, 'a', -1, right, at).kind).toBe('ignored');
    expect(answerMatch(m, 'a', 0, 'nope', at).kind).toBe('ignored');
    expect(answerMatch(m, 'a', 0, right, endsAt(m) + LATE_ANSWER_MS).kind).toBe('scored');
    expect(answerMatch(m, 'a', 0, right, endsAt(m) + LATE_ANSWER_MS + 1).kind).toBe('ignored');
    expect(answerMatch(forfeit(m, 'b', at), 'a', 0, right, at).kind).toBe('ignored');
  });

  it('holds answers that come before anyone could have read the question', () => {
    const m = newMatch();
    const right = m.questions(0).correctId;
    expect(answerMatch(m, 'a', 0, right, START - 300)).toEqual({ kind: 'early', waitMs: 300 + MIN_THINK_MS });
    const t = START + 2000;
    const { match } = play(m, 'a', false, t);
    const soonest = t + answerPauseMs('math-rush', false) + MIN_THINK_MS;
    expect(match.openAt.a).toBe(soonest);
    expect(answerMatch(match, 'a', 1, match.questions(1).correctId, soonest - 1)).toEqual({ kind: 'early', waitMs: 1 });
    // One player's pause never slows the other.
    expect(match.openAt.b).toBe(START + MIN_THINK_MS);
  });

  it('ends on a knockout for either side', () => {
    for (const side of ['a', 'b'] as const) {
      let m = newMatch();
      while (!m.over) ({ match: m } = play(m, side, true));
      expect(m.over).toMatchObject({ reason: 'knockout', winner: side });
      expect(powerFor(m.tug, side)).toBe(DUEL_MAX_POWER);
      expect(m.over.at).toBeLessThan(endsAt(m));
    }
  });

  it('gives time-up to the stronger side, or calls a draw', () => {
    const end = START + DUEL_TIME_MS;
    expect(timeUp(newMatch(), end).over).toMatchObject({ reason: 'time', winner: 'draw' });
    expect(timeUp(play(newMatch(), 'b', true).match, end).over).toMatchObject({ winner: 'b' });
  });

  it('lets the player who stayed win, and nobody when both left', () => {
    const left = forfeit(newMatch(), 'a', START + 5);
    expect(resultFor(left.over!, 'b')).toBe('win');
    expect(resultFor(left.over!, 'a')).toBe('lose');
    const gone = abandon(newMatch(), START + 5);
    expect(resultFor(gone.over!, 'a')).toBeNull();
    // Over is over.
    expect(timeUp(left, START + 10).over).toBe(left.over);
    expect(forfeit(left, 'b', START + 10).over).toBe(left.over);
  });
});

describe('names and codes', () => {
  it('builds names only from positions in the lists', () => {
    const rng = createRng(1);
    for (let i = 0; i < 200; i++) {
      const name = randomName(rng);
      expect(isNameParts(name)).toBe(true);
      expect(nameText(name)).toMatch(/^[A-Z][a-z]+ [A-Z][a-z]+$/);
    }
    for (const bad of ['Kim', [0], [0, 1, 2], [-1, 0], [0, 9999], [0.5, 1], ['0', '1'], null, {}]) {
      expect(isNameParts(bad)).toBe(false);
    }
  });

  it('makes codes that read back however they are typed', () => {
    expect(CODE_WORDS.every((w) => /^[A-Z]{5}$/.test(w))).toBe(true);
    expect(new Set(CODE_WORDS).size).toBe(CODE_WORDS.length);
    const rng = createRng(2);
    for (let i = 0; i < 200; i++) {
      const code = makeRoomCode(rng);
      expect(parseRoomCode(code)).toBe(code);
      expect(parseRoomCode(` ${code.toLowerCase().replace('-', ' ')} `)).toBe(code);
      expect(parseRoomCode(code.replace('-', ''))).toBe(code);
    }
    for (const bad of ['', 'MANGO', '428', 'MANGO-42', 'MANGO-4281', 'XXXXX-428', 'MANGO-428; x']) {
      expect(parseRoomCode(bad)).toBeNull();
    }
  });
});
