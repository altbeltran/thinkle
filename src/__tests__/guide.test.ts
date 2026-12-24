import { beforeEach, describe, expect, it, jest } from '@jest/globals';

import { GAME_IDS } from '@/games/registry';
import { MEET, TIPS, firstStep, guideNow, isTip, playText } from '@/guide/guide';
import { WAKE_PUZZLES } from '@/guide/wakeMo';
import { useGuide } from '@/store/guide';
import { FILM, FILM_HITS, FILM_LENGTH, FILM_TITLE_DONE, OPENING, lineAt } from '@/story/opening';
import { KEY_LANDS } from '@/story/goal';
import { nextCastle, raiseCastle } from '@/world/castle';
import { goalOf } from '@/world/goal';
import { addTo } from '@/world/resources';
import { STARTER, gamesFor, rewardFor } from '@/world/rewards';
import { startLevels } from '@/world/upgrades';

jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} },
}));

const firstRound = (correct: number) =>
  rewardFor(
    {
      gameId: 'math-rush',
      mode: 'rush',
      difficulty: 'easy',
      score: 100,
      correct,
      attempts: correct,
      accuracy: 100,
      bestStreak: correct,
      durationMs: 30_000,
      finishedAt: 1000,
    },
    { workoutCompletedNow: false, challengeCompletedNow: false },
  );

describe('the opening story', () => {
  it('is short, and every page has its own picture and a line that fits a small phone', () => {
    expect(OPENING).toHaveLength(8);
    expect(new Set(OPENING.map((p) => p.scene)).size).toBe(OPENING.length);
    for (const page of OPENING) expect(page.text.length).toBeLessThanOrEqual(125);
  });

  it('starts with the world and ends with the player', () => {
    expect(OPENING[0].scene).toBe('bright');
    expect(OPENING.at(-1)?.scene).toBe('you');
  });

  it('tells the same story as the game: four keys', () => {
    expect(KEY_LANDS).toHaveLength(4);
    expect(OPENING.find((p) => p.scene === 'keys')?.text).toContain('four keys');
  });
});

describe('the opening film', () => {
  it('shows one line at a time, each long enough to read', () => {
    FILM.forEach((line, i) => {
      expect(line.from).toBeGreaterThanOrEqual(i ? FILM[i - 1].to : 0);
      // Children read about 17 letters in a second.
      expect(line.text.length / (line.to - line.from)).toBeLessThanOrEqual(17);
      expect(line.text.length).toBeLessThanOrEqual(56);
    });
  });

  it('is done talking before the title and the button', () => {
    expect(FILM.at(-1)?.to).toBeLessThan(FILM_TITLE_DONE);
    expect(FILM_TITLE_DONE).toBeLessThan(FILM_LENGTH);
    for (const hit of FILM_HITS) expect(hit).toBeLessThan(FILM_LENGTH);
  });

  it('finds the words for a moment', () => {
    expect(lineAt(0)).toBe(-1);
    expect(lineAt(2)).toBe(0);
    expect(FILM[lineAt(26)].who).toBe('mo');
    expect(FILM[lineAt(36)].who).toBe('muddle');
    expect(FILM[lineAt(60)].who).toBe('mo');
    expect(lineAt(FILM_LENGTH)).toBe(-1);
  });

  it('tells the same story as the pages', () => {
    const all = (lines: readonly { text: string }[]) => lines.map((l) => l.text.toLowerCase()).join(' ');
    for (const word of ['thinkle world', 'castle', 'brain fog', 'gray', 'keys', 'only mo', 'light', 'you.']) {
      expect(all(FILM)).toContain(word);
      expect(all(OPENING)).toContain(word);
    }
  });
});

describe('waking Mo', () => {
  it('has three puzzles, each with one right answer among different tiles', () => {
    expect(WAKE_PUZZLES).toHaveLength(3);
    for (const { options, answer } of WAKE_PUZZLES) {
      expect(new Set(options.map((o) => o.label)).size).toBe(options.length);
      expect(options[answer]).toBeDefined();
    }
  });

  it('has answers that are really right', () => {
    const [find, sum, next] = WAKE_PUZZLES;
    expect(find.ask.toLowerCase()).toContain(find.options[find.answer].label.toLowerCase());
    const [, a, b] = /(\d) \+ (\d)/.exec(sum.ask)!;
    expect(sum.options[sum.answer].label).toBe(String(Number(a) + Number(b)));
    // The row takes turns, so the next picture is the one from two places back.
    expect(next.options[next.answer].label).toBe(next.row!.at(-2)!.label);
  });
});

describe('the guide in the village', () => {
  const small = { castle: 1, canRaise: false };

  it('goes from meeting the village to playing, building and the story', () => {
    expect(guideNow('meet', small)).toBe('meet');
    expect(guideNow('play', small)).toBe('play');
    expect(guideNow('play', { castle: 1, canRaise: true })).toBe('build');
    expect(guideNow('play', { castle: 2, canRaise: false })).toBe('friends');
    expect(guideNow('done', small)).toBe('done');
  });

  it('has nothing to explain to someone whose castle has grown', () => {
    expect(firstStep(1)).toBe('meet');
    expect(firstStep(3)).toBe('done');
    expect(guideNow('meet', { castle: 3, canRaise: false })).toBe('done');
  });

  it('names what is missing after the first round, and never blames', () => {
    expect(playText(false, { amount: 12, name: 'Gold' })).toContain('first game');
    expect(playText(true, { amount: 7, name: 'Gold' })).toBe('Well played! 7 more gold and the castle can grow.');
    // Everything it says about the way on is about the castle's next level.
    expect(MEET.map((m) => m.look)).toEqual(['castle', 'fog', 'home']);
  });

  it('says how many games there are, and gets it right', () => {
    expect(GAME_IDS).toHaveLength(7);
    expect(TIPS.games).toContain('seven');
    expect(isTip('games')).toBe(true);
    expect(isTip('home')).toBe(false);
  });
});

describe('the first round', () => {
  it('is a game that earns what the castle still needs', () => {
    const goal = goalOf({ castle: 1, wallet: STARTER, levels: startLevels() });
    expect(goal).toMatchObject({ for: 'castle', need: 'gold' });
    expect(gamesFor(goal!.need)[0]).toBe('math-rush');
  });

  it('makes the castle grow after twelve right answers, but not before playing', () => {
    expect(nextCastle(1, STARTER)?.ready).toBe(false);
    expect(raiseCastle(1, addTo(STARTER, firstRound(12)))?.castle).toBe(2);
  });

  it('takes two rounds with only six right answers each', () => {
    const once = addTo(STARTER, firstRound(6));
    expect(nextCastle(1, once)?.ready).toBe(false);
    expect(nextCastle(1, addTo(once, firstRound(6)))?.ready).toBe(true);
  });
});

describe('the saved guide', () => {
  beforeEach(() => {
    useGuide.setState(useGuide.getInitialState(), true);
  });

  it('leaves everyone alone who played before it existed', () => {
    expect(useGuide.getState()).toMatchObject({ step: 'done', tips: [] });
  });

  it('shows the film once, also to players from before it', () => {
    expect(useGuide.getState().sawFilm).toBe(false);
    useGuide.getState().openingDone();
    expect(useGuide.getState().sawFilm).toBe(true);
  });

  it('starts after the welcome, with one tip for each tab', () => {
    useGuide.getState().start(1);
    expect(useGuide.getState().step).toBe('meet');
    expect([...useGuide.getState().tips].sort()).toEqual(Object.keys(TIPS).sort());
    useGuide.getState().tipSeen('games');
    useGuide.getState().tipSeen('games');
    expect(useGuide.getState().tips).not.toContain('games');
    expect(useGuide.getState().tips).toHaveLength(3);
  });

  it('can be stopped at any time', () => {
    useGuide.getState().start(1);
    useGuide.getState().goTo('done');
    expect(guideNow(useGuide.getState().step, { castle: 1, canRaise: true })).toBe('done');
  });
});
