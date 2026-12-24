import { GAMES, getGame } from '@/games/registry';
import type { GameId, SessionResult } from '@/games/types';
import { offer, pay, type Amounts, type Offer, type Wallet } from '@/world/resources';
import { resourceFor } from '@/world/rewards';
import { getMonster, isMonsterId, type MonsterId } from './catalog';
import type { Rarity } from './collection';

/**
 * Friendship and growing. Playing makes friends, friends can grow, and a grown friend only looks
 * different: no creature ever changes a game, a duel or a match. Friendship never goes down.
 */
export type Look = 1 | 2 | 3;
export const TOP_LOOK = 3;

/** The friendship each look needs. */
export const HEARTS: Record<Look, number> = { 1: 0, 2: 8, 3: 24 };
export const BEST_FRIENDS = HEARTS[TOP_LOOK];
/** Right answers a round needs before it counts as played together. */
const REAL_ROUND = 3;

/** What growing costs, all in the resource that the creature's own skill earns. */
const PRICE: Record<Rarity, Record<2 | 3, number>> = {
  common: { 2: 40, 3: 120 },
  rare: { 2: 50, 3: 150 },
  epic: { 2: 70, 3: 200 },
  legendary: { 2: 100, 3: 300 },
};

export interface Friend {
  hearts: number;
  /** The best look reached. */
  look: Look;
  /** The look it wears now. */
  wears: Look;
}

/** Everything saved about creatures. Which ones are free isn't here: that follows from the story and the games played. */
export interface Friends {
  /** Walks beside the student. */
  companion: MonsterId | null;
  known: Partial<Record<MonsterId, Friend>>;
}

export const noFriends = (): Friends => ({ companion: null, known: {} });

export function friendOf(friends: Friends, id: MonsterId): Friend {
  return friends.known[id] ?? { hearts: 0, look: 1, wears: 1 };
}

const withFriend = (friends: Friends, id: MonsterId, change: Partial<Friend>): Friends => ({
  ...friends,
  known: { ...friends.known, [id]: { ...friendOf(friends, id), ...change } },
});

const nextLookOf = (friend: Friend): 2 | 3 | null => (friend.look === TOP_LOOK ? null : ((friend.look + 1) as 2 | 3));

/**
 * A finished round. Every free creature of that skill becomes a better friend, and so does the
 * companion, whatever you played. Says who is now a good enough friend to grow.
 */
export function playTogether(
  friends: Friends,
  free: readonly MonsterId[],
  result: Pick<SessionResult, 'gameId' | 'correct'>,
): { friends: Friends; closer: MonsterId[] } {
  const skill = getGame(result.gameId)?.skill;
  if (result.correct < REAL_ROUND || !skill) return { friends, closer: [] };
  let next = friends;
  const closer: MonsterId[] = [];
  for (const id of free) {
    const more = (getMonster(id).skill === skill ? 1 : 0) + (friends.companion === id ? 1 : 0);
    const friend = friendOf(friends, id);
    const hearts = Math.min(friend.hearts + more, BEST_FRIENDS);
    if (hearts === friend.hearts) continue;
    next = withFriend(next, id, { hearts });
    const look = nextLookOf(friend);
    if (look && friend.hearts < HEARTS[look] && hearts >= HEARTS[look]) closer.push(id);
  }
  return { friends: next, closer };
}

export interface Growth extends Offer {
  look: 2 | 3;
  hearts: number;
  /** The friendship this look needs. */
  needs: number;
}

export function growthPrice(id: MonsterId, rarity: Rarity, look: 2 | 3): Amounts {
  return { [resourceFor(gamesOf(id)[0])]: PRICE[rarity][look] };
}

/** The games that make a creature a better friend. They all earn the same resource. */
export function gamesOf(id: MonsterId): GameId[] {
  const { skill } = getMonster(id);
  return GAMES.filter((g) => g.skill === skill).map((g) => g.id);
}

/** The next look, with everything it needs. Null once a creature has every look. */
export function nextGrowth(id: MonsterId, rarity: Rarity, friends: Friends, wallet: Wallet): Growth | null {
  const friend = friendOf(friends, id);
  const look = nextLookOf(friend);
  if (!look) return null;
  const cost = offer(wallet, growthPrice(id, rarity, look));
  const needs = HEARTS[look];
  return { ...cost, look, hearts: friend.hearts, needs, ready: cost.ready && friend.hearts >= needs };
}

/** Pays for the next look and puts it on. Null when it can't be done, and then nothing changes. */
export function grow(
  id: MonsterId,
  rarity: Rarity,
  v: { monsters: Friends; wallet: Wallet },
): { monsters: Friends; wallet: Wallet } | null {
  const next = nextGrowth(id, rarity, v.monsters, v.wallet);
  const wallet = next?.ready ? pay(v.wallet, next.price) : null;
  return next && wallet
    ? { monsters: withFriend(v.monsters, id, { look: next.look, wears: next.look }), wallet }
    : null;
}

/** Changes to a look it already has. */
export function wear(id: MonsterId, look: Look, friends: Friends): Friends | null {
  return look <= friendOf(friends, id).look ? withFriend(friends, id, { wears: look }) : null;
}

const asLook = (v: unknown, top: Look): Look => ((v === 1 || v === 2 || v === 3) && v <= top ? v : top);

/** Safe friendships from a save or a backup file, whatever state it is in. */
export function readFriends(from: unknown): Friends {
  const f = from && typeof from === 'object' ? (from as Record<string, unknown>) : {};
  const saved = f.known && typeof f.known === 'object' ? (f.known as Record<string, unknown>) : {};
  const known: Friends['known'] = {};
  for (const [id, v] of Object.entries(saved)) {
    if (!isMonsterId(id) || !v || typeof v !== 'object') continue;
    const { hearts, look, wears } = v as Record<string, unknown>;
    const top = look === 2 || look === 3 ? look : 1;
    const h = typeof hearts === 'number' && Number.isFinite(hearts) ? Math.floor(hearts) : 0;
    known[id] = { hearts: Math.min(Math.max(h, 0), BEST_FRIENDS), look: top, wears: asLook(wears, top) };
  }
  return { companion: isMonsterId(f.companion) ? f.companion : null, known };
}
