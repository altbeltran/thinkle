import { describe, expect, it } from '@jest/globals';
import {
  BASE_POINTS,
  MAX_STAGE,
  MAX_TIME_BONUS_MS,
  TIME_BONUS_MS,
  accuracy,
  answerEvents,
  applyAnswer,
  comboMultiplier,
  feedbackFor,
  finalizeSession,
  initialSession,
  isGolden,
  pointsFor,
  rampTier,
  resultMessage,
  speedBonus,
  stageFor,
  type SessionState,
} from '@/games/scoring';
import { createRng } from '@/games/rng';

describe('scoring', () => {
  it('awards base points for the first correct answer', () => {
    const s = applyAnswer(initialSession(), { correct: true, difficulty: 'easy' });
    expect(s.score).toBe(BASE_POINTS.easy);
    expect(s.correct).toBe(1);
    expect(s.attempts).toBe(1);
    expect(s.streak).toBe(1);
  });

  it('multiplies points with combos at 5, 10 and 20 in a row', () => {
    expect([1, 4, 5, 9, 10, 19, 20, 99].map(comboMultiplier)).toEqual([1, 1, 2, 2, 3, 3, 4, 4]);
    expect(pointsFor('hard', 3)).toBe(BASE_POINTS.hard);
    expect(pointsFor('easy', 5)).toBe(BASE_POINTS.easy * 2);
    expect(pointsFor('easy', 10, 5)).toBe((BASE_POINTS.easy + 5) * 3);
  });

  it('rewards quick answers with a small speed bonus', () => {
    expect(speedBonus(undefined)).toBe(0);
    expect(speedBonus(-5)).toBe(0);
    expect(speedBonus(800)).toBe(5);
    expect(speedBonus(1200)).toBe(5);
    expect(speedBonus(1800)).toBe(2);
    expect(speedBonus(2500)).toBe(0);
  });

  it('raises the in-round level every 6 correct answers, up to the max', () => {
    expect(stageFor(0)).toBe(1);
    expect(stageFor(5)).toBe(1);
    expect(stageFor(6)).toBe(2);
    expect(stageFor(13, 5)).toBe(3);
    expect(stageFor(1000)).toBe(MAX_STAGE);
    expect(stageFor(-3)).toBe(1);
  });

  it('never subtracts points for a wrong answer — it only resets the streak', () => {
    let s = initialSession();
    s = applyAnswer(s, { correct: true, difficulty: 'medium' });
    s = applyAnswer(s, { correct: true, difficulty: 'medium' });
    const before = s.score;
    s = applyAnswer(s, { correct: false, difficulty: 'medium' });
    expect(s.score).toBe(before);
    expect(s.streak).toBe(0);
    expect(s.bestStreak).toBe(2);
    expect(s.attempts).toBe(3);
  });

  it('ignores negative bonuses', () => {
    const s = applyAnswer(initialSession(), { correct: true, difficulty: 'easy', bonus: -50 });
    expect(s.score).toBe(BASE_POINTS.easy);
  });

  it('tracks reaction times and longest sequence only for correct answers', () => {
    let s = applyAnswer(initialSession(), { correct: true, difficulty: 'easy', reactionMs: 300, sequenceLength: 5 });
    s = applyAnswer(s, { correct: false, difficulty: 'easy', reactionMs: 900, sequenceLength: 9 });
    expect(s.reactionTimes).toEqual([300]);
    expect(s.longestSequence).toBe(5);
  });

  it('computes accuracy safely', () => {
    expect(accuracy(0, 0)).toBe(0);
    expect(accuracy(3, 4)).toBe(75);
    expect(accuracy(2, 3)).toBe(67);
  });

  it('finalizes a session into a result', () => {
    let s = initialSession();
    s = applyAnswer(s, { correct: true, difficulty: 'easy', reactionMs: 400 });
    s = applyAnswer(s, { correct: true, difficulty: 'easy', reactionMs: 200 });
    const r = finalizeSession(s, {
      gameId: 'reaction-rush',
      mode: 'timed30',
      difficulty: 'easy',
      durationMs: 30000,
      finishedAt: 1,
    });
    expect(r.accuracy).toBe(100);
    expect(r.avgReactionMs).toBe(300);
    expect(r.longestSequence).toBeUndefined();
  });

  it('reports combos, level-ups and bonus time exactly when they happen', () => {
    const play = (n: number, start: SessionState = initialSession()) => {
      let s = start;
      const all = [];
      for (let i = 0; i < n; i++) {
        const next = applyAnswer(s, { correct: true, difficulty: 'easy' });
        const ev = answerEvents(s, next, true);
        all.push(ev);
        s = ev.timeBonusMs ? { ...next, bonusTimeMs: next.bonusTimeMs + ev.timeBonusMs } : next;
      }
      return { s, all };
    };
    const { s, all } = play(30);
    expect(all[4].comboUp).toBe(2);
    expect(all[9].comboUp).toBe(3);
    expect(all[19].comboUp).toBe(4);
    expect(all.filter((e) => e.comboUp).length).toBe(3);
    expect(all[5].stageUp).toBe(2);
    expect(all.filter((e) => e.timeBonusMs).length).toBe(MAX_TIME_BONUS_MS / TIME_BONUS_MS);
    expect(s.bonusTimeMs).toBe(MAX_TIME_BONUS_MS);
    expect(all[0].gained).toBe(BASE_POINTS.easy);
  });

  it('gives no bonus time in practice and no events for a miss', () => {
    let s = initialSession();
    for (let i = 0; i < 4; i++) s = applyAnswer(s, { correct: true, difficulty: 'easy' });
    const fifth = applyAnswer(s, { correct: true, difficulty: 'easy' });
    expect(answerEvents(s, fifth, false).timeBonusMs).toBeUndefined();
    const miss = applyAnswer(s, { correct: false, difficulty: 'easy' });
    expect(answerEvents(s, miss, true)).toEqual({ gained: 0 });
  });

  it('ramps tiers within a session and caps them', () => {
    expect(rampTier(0, 0)).toBe(0);
    expect(rampTier(0, 6)).toBe(1);
    expect(rampTier(0, 100)).toBe(2);
    expect(rampTier(3, 100, 6, 1)).toBe(4);
  });

  it('gives positive feedback both ways', () => {
    const rng = createRng(1);
    expect(feedbackFor(true, 12, rng)).toBe('Unstoppable!');
    expect(feedbackFor(true, 6, rng)).toBe('On a roll!');
    for (let i = 0; i < 20; i++) {
      expect(feedbackFor(false, 0, rng)).not.toMatch(/wrong|bad|fail/i);
    }
  });

  it('always uses encouraging result messages', () => {
    for (const acc of [0, 10, 49, 50, 75, 95]) {
      const m = resultMessage({ accuracy: acc, attempts: 10 });
      expect(m.title).not.toMatch(/bad|poor|fail|wrong/i);
      expect(m.body).not.toMatch(/bad|poor|fail|wrong/i);
    }
    expect(resultMessage({ accuracy: 0, attempts: 0 }).title).toBe('Ready when you are!');
  });
});

describe('golden questions', () => {
  it('come at a fixed pace, never by luck', () => {
    const golden = Array.from({ length: 24 }, (_, i) => i).filter(isGolden);
    expect(golden).toEqual([6, 13, 20]);
  });

  it('count twice when right, and cost nothing when missed', () => {
    const plain = applyAnswer(initialSession(), { correct: true, difficulty: 'easy', bonus: 4 });
    const golden = applyAnswer(initialSession(), { correct: true, difficulty: 'easy', bonus: 4, golden: true });
    expect(golden.score).toBe(plain.score * 2);
    expect(applyAnswer(plain, { correct: false, difficulty: 'easy', golden: true }).score).toBe(plain.score);
  });
});
