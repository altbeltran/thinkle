import { DUEL_TIME_MS } from '@/duel/rules';
import { COUNTED_PER_PAIR } from '@/match/mmr';

export interface Config {
  matchMs: number;
  countdownMs: number;
  /** In a quick match: time to see who you're playing before the countdown. */
  meetMs: number;
  /** Questions are sent this long before the start, so everyone has them in time and nobody has them early. */
  questionsLeadMs: number;
  /** How long a player who loses the connection has to come back to a running match. */
  graceMs: number;
  /** A room nobody uses for this long closes, and its code stops working. */
  roomIdleMs: number;
  maxRooms: number;
  /** Connections from one internet address. Generous, because a whole mobile network can share one. */
  maxPerAddress: number;
  /** Wrong room codes allowed per address per minute. */
  maxBadCodes: number;
  /** Seals every player's MMR card. Changing it resets everyone. */
  ratingSecret: string;
  /** Matches a day between the same two people that change MMR. More are just for fun. */
  maxSamePair: number;
  /** In a quick match: after this long, play anyone, however far apart in MMR. */
  anyoneAfterMs: number;
  /** Read the visitor's address from X-Forwarded-For. Only safe behind your own proxy. */
  trustProxy: boolean;
}

export const DEFAULTS: Config = {
  matchMs: DUEL_TIME_MS,
  countdownMs: 2600,
  meetMs: 2500,
  questionsLeadMs: 500,
  graceMs: 15_000,
  roomIdleMs: 10 * 60_000,
  maxRooms: 2000,
  maxPerAddress: 200,
  maxBadCodes: 30,
  ratingSecret: 'only-for-tests',
  maxSamePair: COUNTED_PER_PAIR,
  anyoneAfterMs: 8000,
  trustProxy: false,
};
