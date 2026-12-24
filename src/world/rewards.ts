import { GAME_PACE } from '@/duel/rules';
import { GAMES, getGame, type Skill } from '@/games/registry';
import type { Difficulty, GameId, SessionResult } from '@/games/types';
import type { GameStats, SessionOutcome } from '@/progression/profile';
import { RESOURCE_IDS, emptyWallet, type Amounts, type ResourceId, type Wallet } from './resources';

/**
 * What playing is worth. This is the only place that turns a round into resources,
 * whatever mode it was played in, so the balance can be changed here alone.
 */

/** Each skill earns one resource. */
const EARNS: Record<Skill, ResourceId> = {
  Math: 'gold',
  Memory: 'wood',
  Logic: 'stone',
  Focus: 'stone',
  Colors: 'crystal',
};

/**
 * For each right answer in Sum Sprint. Other games are paid by how long an answer takes there,
 * so one number remembered in Digit Vault is worth several quick colors.
 */
const PER_ANSWER: Record<Difficulty, number> = { easy: 1, medium: 1.5, hard: 2 };
/** The most one round can earn, so a marathon round isn't worth more than playing a few games. */
export const ROUND_LIMIT = 60;
/** Wrong answers that cancel one right answer. With four choices, blind tapping earns nothing. */
const GUESSES = 3;
/** Finishing today's three workout games gives a little of everything. */
const WORKOUT_BONUS = 15;
const CHALLENGE_BONUS: Amounts = { crystal: 20 };

/** Everyone starts one good round of sums away from the first castle upgrade: the wood is already there. */
export const STARTER: Wallet = { gold: 28, wood: 30, stone: 20, crystal: 10 };
/** The most that games played before the village existed can add, for each resource. */
export const PAST_PLAY_LIMIT = 100;

export function resourceFor(game: GameId): ResourceId {
  return EARNS[getGame(game)!.skill];
}

/** The games that earn a resource, in the order they appear in the app. */
export function gamesFor(resource: ResourceId): GameId[] {
  return GAMES.filter((g) => EARNS[g.skill] === resource).map((g) => g.id);
}

type Bonuses = Pick<SessionOutcome, 'workoutCompletedNow' | 'challengeCompletedNow'>;

/** What the village adds to every round. */
export interface Boosts {
  /** Share added to what the round earned: 0.2 = a fifth more. */
  more: number;
  /** Crystals the mine adds. */
  crystals: number;
}
const NO_BOOSTS: Boosts = { more: 0, crystals: 0 };

/** The resources one finished round earns. */
export function rewardFor(result: SessionResult, bonuses: Bonuses, boosts: Boosts = NO_BOOSTS): Amounts {
  const wrong = Math.max(0, result.attempts - result.correct);
  const right = Math.max(0, result.correct - Math.floor(wrong / GUESSES));
  const earned = emptyWallet();
  const round = Math.min(Math.round(right * GAME_PACE[result.gameId] * PER_ANSWER[result.difficulty]), ROUND_LIMIT);
  earned[resourceFor(result.gameId)] = round + Math.ceil(round * boosts.more);
  // Never more crystals than the round itself was worth, so quitting early again and again doesn't pay.
  earned.crystal += Math.min(boosts.crystals, round);
  if (bonuses.workoutCompletedNow) for (const id of RESOURCE_IDS) earned[id] += WORKOUT_BONUS;
  if (bonuses.challengeCompletedNow) for (const id of RESOURCE_IDS) earned[id] += CHALLENGE_BONUS[id] ?? 0;
  return Object.fromEntries(RESOURCE_IDS.filter((id) => earned[id] > 0).map((id) => [id, earned[id]]));
}

/** What a player starts with. People who played before the village existed get something for those games. */
export function startingWallet(stats: Partial<Record<GameId, Pick<GameStats, 'totalCorrect'>>>): Wallet {
  const past = emptyWallet();
  for (const g of GAMES) {
    past[EARNS[g.skill]] += Math.round(Math.max(0, stats[g.id]?.totalCorrect ?? 0) * GAME_PACE[g.id]);
  }
  return Object.fromEntries(
    RESOURCE_IDS.map((id) => [id, STARTER[id] + Math.min(past[id], PAST_PLAY_LIMIT)]),
  ) as Wallet;
}
