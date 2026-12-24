import { beforeEach, describe, expect, it, jest } from '@jest/globals';

import { ISLET_SPOTS, whoIsOut } from '@/monsters/village';
import { readBackup, writeBackup } from '@/backup/backup';
import { collect, restore } from '@/backup/stores';
import { MONSTER_ART } from '@/components/story/monsterArt';
import { GAMES, type Skill } from '@/games/registry';
import type { SessionResult } from '@/games/types';
import { MONSTERS, MONSTER_IDS, getMonster, type MonsterId } from '@/monsters/catalog';
import {
  ROUNDS_TO_MEET,
  freeMonsters,
  levelThatFrees,
  needsPlus,
  rarityOf,
  roundsOf,
  type Stats,
} from '@/monsters/collection';
import {
  BEST_FRIENDS,
  HEARTS,
  friendOf,
  gamesOf,
  grow,
  growthPrice,
  nextGrowth,
  noFriends,
  playTogether,
  readFriends,
  wear,
  type Friends,
} from '@/monsters/friends';
import { useProgress } from '@/store/progress';
import { useStory } from '@/store/story';
import { useWorld } from '@/store/world';
import { ALL_LEVELS } from '@/story/chapters';
import type { StarMap } from '@/story/rules';
import { emptyWallet, type Wallet } from '@/world/resources';
import { resourceFor } from '@/world/rewards';

jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} },
}));

const rich: Wallet = { gold: 9999, wood: 9999, stone: 9999, crystal: 9999 };
const allStars: StarMap = Object.fromEntries(ALL_LEVELS.map((l) => [l.id, 1]));
const plays = (n: number) => ({ plays: n });
const hue = { gameId: 'color-match', correct: 9 } as const;
const round = (over: Partial<SessionResult> = {}): SessionResult => ({
  gameId: 'color-match',
  mode: 'rush',
  difficulty: 'easy',
  score: 100,
  bestStreak: 5,
  durationMs: 45_000,
  finishedAt: 1000,
  accuracy: 90,
  correct: 9,
  attempts: 10,
  ...over,
});
/** A friend with this much friendship. */
const known = (id: MonsterId, hearts: number, look: 1 | 2 | 3 = 1): Friends => ({
  companion: null,
  known: { [id]: { hearts, look, wears: look } },
});

describe('the creatures', () => {
  it('each have their own id, name, sentence and lines', () => {
    expect(MONSTERS).toHaveLength(28);
    for (const key of ['id', 'name', 'about'] as const) {
      expect(new Set(MONSTERS.map((m) => m[key])).size).toBe(MONSTERS.length);
    }
    const lines = MONSTERS.flatMap((m) => m.lines);
    expect(new Set(lines).size).toBe(lines.length);
    // A line has to fit in a small speech bubble.
    lines.forEach((l) => expect(l.length).toBeLessThanOrEqual(44));
  });

  it('have every picture, and only the ones in the story have a foggy one', () => {
    // A picture that is missing from the folder already fails when the list is read.
    for (const { id } of MONSTERS) {
      expect(MONSTER_ART[id].looks.filter(Boolean)).toHaveLength(3);
      expect([id, MONSTER_ART[id].muddled !== undefined]).toEqual([id, levelThatFrees(id) !== null]);
    }
  });

  it('are spread over every skill, and every skill has one that needs no story', () => {
    for (const skill of new Set<Skill>(GAMES.map((g) => g.skill))) {
      const mine = MONSTERS.filter((m) => m.skill === skill);
      expect(mine.length).toBeGreaterThanOrEqual(5);
      expect(mine.filter((m) => !levelThatFrees(m.id))).toHaveLength(1);
    }
  });

  it('take their rarity from how hard the task was', () => {
    expect(rarityOf('muddle')).toBe('legendary');
    for (const id of ['grizzle', 'jumble', 'fogwing', 'snorvel', 'gulo', 'bakunawa'] as const)
      expect(rarityOf(id)).toBe('epic');
    for (const id of ['bolt', 'swoop', 'dabble'] as const) expect(rarityOf(id)).toBe('rare');
    expect(rarityOf('smudge')).toBe('common');
  });
});

describe('who is free', () => {
  it('follows from the story, so earlier players have their friends at once', () => {
    expect(freeMonsters({}, {})).toEqual([]);
    expect(freeMonsters({ 'meadow-1': 2, 'meadow-2': 1, 'falls-1': 0 }, {})).toEqual(['smudge', 'inkling']);
    expect(freeMonsters(allStars, {})).toHaveLength(23);
  });

  it('keeps Bolt and Swoop out until they stop running away', () => {
    expect(freeMonsters({ 'meadow-5': 3, 'caves-5': 3 }, {})).toEqual([]);
    expect(freeMonsters({ 'castle-5': 1 }, {})).toEqual(['bolt']);
    expect(levelThatFrees('swoop')!.id).toBe('castle-9');
  });

  it('adds the other friends for playing games of their skill', () => {
    const almost: Stats = { 'math-rush': plays(ROUNDS_TO_MEET - 1) };
    expect(roundsOf('Math', almost)).toBe(ROUNDS_TO_MEET - 1);
    expect(freeMonsters({}, almost)).toEqual([]);
    expect(freeMonsters({}, { ...almost, 'color-math': plays(1) })).toEqual(['pipsy']);
  });

  it('knows which ones live in lands of Thinkle Plus', () => {
    const free = { plus: false, keptLands: [], keptRivals: [] };
    const out = MONSTER_IDS.filter((id) => !needsPlus(id, free));
    // Two free lands, and the five friends. Gloomlet already helps in the meadow.
    expect(out).toEqual([
      ...['smudge', 'inkling', 'grizzle', 'splash', 'tally', 'jumble', 'gloom'],
      ...['dabble', 'pipsy', 'keepsy', 'jig', 'blink'],
    ]);
    expect(MONSTER_IDS.some((id) => needsPlus(id, { ...free, plus: true }))).toBe(false);
    expect(needsPlus('echo', { ...free, keptLands: ['caves'] })).toBe(false);
  });
});

describe('friendship', () => {
  it('grows for every free creature of the skill you play, and nobody else', () => {
    const { friends } = playTogether(noFriends(), ['smudge', 'inkling', 'splash'], hue);
    expect(friendOf(friends, 'smudge').hearts).toBe(1);
    expect(friendOf(friends, 'inkling').hearts).toBe(1);
    expect(friendOf(friends, 'splash').hearts).toBe(0);
    expect(friendOf(friends, 'grizzle').hearts).toBe(0);
  });

  it('grows for your companion whatever you play, and faster in its own games', () => {
    const with_ = (companion: MonsterId) =>
      friendOf(playTogether({ companion, known: {} }, ['smudge', 'splash'], hue).friends, companion).hearts;
    expect(with_('splash')).toBe(1);
    expect(with_('smudge')).toBe(2);
    expect(with_('muddle')).toBe(0); // not free yet
  });

  it('needs a real round, stops at the top, and says when someone can grow', () => {
    const start = known('smudge', HEARTS[2] - 1);
    expect(playTogether(start, ['smudge'], { ...hue, correct: 2 })).toEqual({ friends: start, closer: [] });
    expect(playTogether(start, ['smudge'], hue).closer).toEqual(['smudge']);
    expect(playTogether(known('smudge', HEARTS[2]), ['smudge'], hue).closer).toEqual([]);
    const best = known('smudge', BEST_FRIENDS, 3);
    expect(playTogether(best, ['smudge'], hue).friends).toBe(best);
  });
});

describe('growing', () => {
  it('needs friendship and resources, and takes exactly the price', () => {
    const v = { monsters: known('smudge', HEARTS[2]), wallet: { ...emptyWallet(), crystal: 45 } };
    expect(growthPrice('smudge', 'common', 2)).toEqual({ crystal: 40 });
    expect(grow('smudge', 'common', { ...v, monsters: known('smudge', HEARTS[2] - 1) })).toBeNull();
    expect(grow('smudge', 'common', { ...v, wallet: { ...v.wallet, crystal: 39 } })).toBeNull();
    const grown = grow('smudge', 'common', v)!;
    expect(grown.wallet.crystal).toBe(5);
    expect(friendOf(grown.monsters, 'smudge')).toEqual({ hearts: HEARTS[2], look: 2, wears: 2 });
    expect(v.wallet.crystal).toBe(45);
  });

  it('goes one look at a time and ends after three', () => {
    let v = { monsters: known('muddle', BEST_FRIENDS), wallet: rich };
    v = grow('muddle', 'legendary', v)!;
    v = grow('muddle', 'legendary', v)!;
    expect(friendOf(v.monsters, 'muddle').look).toBe(3);
    expect(nextGrowth('muddle', 'legendary', v.monsters, v.wallet)).toBeNull();
    expect(grow('muddle', 'legendary', v)).toBeNull();
  });

  it('is paid with what the creature’s own games earn', () => {
    for (const id of MONSTER_IDS) {
      const [resource] = Object.keys(growthPrice(id, rarityOf(id), 3));
      expect(gamesOf(id).length).toBeGreaterThan(0);
      gamesOf(id).forEach((g) => expect(resourceFor(g)).toBe(resource));
      expect(growthPrice(id, rarityOf(id), 3)[resource as 'gold']!).toBeGreaterThan(
        growthPrice(id, rarityOf(id), 2)[resource as 'gold']!,
      );
    }
  });

  it('lets you go back to a look you had', () => {
    const v = known('nod', 10, 2);
    expect(friendOf(wear('nod', 1, v)!, 'nod')).toEqual({ hearts: 10, look: 2, wears: 1 });
    expect(wear('nod', 3, v)).toBeNull();
  });
});

describe('saved friendships', () => {
  beforeEach(() => {
    useProgress.getState().resetProgress();
    useStory.getState().resetStory();
    useWorld.getState().resetWorld();
  });

  it('grow through the one place that saves rounds', () => {
    useStory.getState().recordLevel('meadow-1', 1);
    useWorld.setState({ monsters: known('smudge', HEARTS[2] - 1) });
    const outcome = useProgress.getState().recordSession(round());
    expect(outcome.closer).toEqual(['smudge']);
    expect(outcome.joined).toEqual([]);
    expect(friendOf(useWorld.getState().monsters, 'smudge').hearts).toBe(HEARTS[2]);
  });

  it('say once when a new friend arrives', () => {
    const joined = Array.from({ length: ROUNDS_TO_MEET + 1 }, (_, i) =>
      useProgress.getState().recordSession(round({ finishedAt: 1000 + i })),
    ).map((o) => o.joined);
    expect(joined.filter((j) => j!.length > 0)).toEqual([['dabble']]);
    expect(joined[ROUNDS_TO_MEET - 1]).toEqual(['dabble']);
  });

  it('are in the backup and come back from it', () => {
    useWorld.setState({ wallet: rich, monsters: { ...known('smudge', BEST_FRIENDS), companion: 'smudge' } });
    expect(useWorld.getState().grow('smudge')).toBe(true);
    expect(useWorld.getState().wear('smudge', 1)).toBe(true);
    const saved = useWorld.getState().monsters;
    const file = writeBackup(collect(), new Date(2026, 11, 24));
    useWorld.getState().resetWorld();
    expect(useWorld.getState().monsters).toEqual(noFriends());
    const read = readBackup(file);
    if (!read.ok) throw new Error('unreadable backup');
    restore(read.data);
    expect(useWorld.getState().monsters).toEqual(saved);
  });

  it('survive a damaged save', () => {
    expect(readFriends(undefined)).toEqual(noFriends());
    expect(readFriends({ companion: 'dragon', known: 'x' })).toEqual(noFriends());
    expect(
      readFriends({
        companion: 'nod',
        known: { smudge: { hearts: 1e9, look: 7, wears: 3 }, nod: { hearts: -4, look: 2, wears: 9 }, x: {}, jig: null },
      }),
    ).toEqual({
      companion: 'nod',
      known: { smudge: { hearts: BEST_FRIENDS, look: 1, wears: 1 }, nod: { hearts: 0, look: 2, wears: 2 } },
    });
  });

  it('getMonster knows everyone', () => MONSTER_IDS.forEach((id) => expect(getMonster(id).id).toBe(id)));
});

describe('who is out in the village', () => {
  const everywhere = () => true;

  it('stays the same all day and changes from day to day', () => {
    const one = whoIsOut(MONSTER_IDS, null, everywhere, '2026-12-24');
    expect(whoIsOut(MONSTER_IDS, null, everywhere, '2026-12-24')).toEqual(one);
    const week = ['25', '26', '27', '28'].map((d) => whoIsOut(MONSTER_IDS, null, everywhere, `2026-12-${d}`));
    expect(week.some((day) => day.sanctuary !== one.sanctuary)).toBe(true);
  });

  it('puts one creature on each open island and never the same one twice', () => {
    const out = Object.values(whoIsOut(MONSTER_IDS, null, everywhere, '2026-12-24'));
    expect(out).toHaveLength(Object.keys(ISLET_SPOTS).length);
    expect(new Set(out).size).toBe(out.length);
  });

  it('leaves out the companion, islands in the fog, and creatures who are not free', () => {
    const free = MONSTER_IDS.slice(0, 3);
    const out = whoIsOut(free, free[0], (id) => id !== 'hall', '2026-12-24');
    expect(out.hall).toBeUndefined();
    expect(Object.values(out).sort()).toEqual([free[1], free[2]].sort());
    expect(whoIsOut([], null, everywhere, '2026-12-24')).toEqual({});
  });
});
