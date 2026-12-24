import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

import { START_MMR, mmrAfter } from '@/match/mmr';
import type { Side } from '@/match/tug';
import { RateLimit } from './rateLimit';

const DAY = 24 * 60 * 60_000;

/** One player's MMR. The id is random and says nothing about who they are. */
export interface Rating {
  id: string;
  mmr: number;
  /** Matches that counted. Goes up by one each time, so it also tells a newer card from an older one. */
  played: number;
  wins: number;
}

/**
 * Keeps score without a database. Each phone holds its own rating on a card sealed with the
 * server's secret: it can be read, but not changed. The server only remembers cards it
 * updated in the last day or two, so that handing in an older card doesn't undo a loss.
 */
export class Ratings {
  private today = new Map<string, Rating>();
  private yesterday = new Map<string, Rating>();
  private dayEnds = Date.now() + DAY;
  private readonly pairs: RateLimit;

  constructor(
    private readonly secret: string,
    maxSamePair: number,
  ) {
    this.pairs = new RateLimit(maxSamePair, DAY);
  }

  /** The rating on a card, or a new one if the card is missing, changed or not ours. */
  open(card: unknown): Rating {
    const rating = typeof card === 'string' ? this.read(card) : null;
    return rating ? this.newest(rating) : { id: randomBytes(12).toString('base64url'), mmr: START_MMR, played: 0, wins: 0 }; // prettier-ignore
  }

  seal({ id, mmr, played, wins }: Rating): string {
    const body = Buffer.from(JSON.stringify([id, mmr, played, wins])).toString('base64url');
    return `${body}.${this.sign(body).toString('base64url')}`;
  }

  newest(rating: Rating): Rating {
    this.roll();
    const known = this.today.get(rating.id) ?? this.yesterday.get(rating.id);
    return known && known.played > rating.played ? known : rating;
  }

  /** False when it's one player on two phones, or two who have already played each other enough today. */
  counts(a: Rating, b: Rating): boolean {
    return a.id !== b.id && !this.pairs.isOver(pairKey(a, b));
  }

  /** Both ratings after a match, or null if it was only for fun. */
  settle(a: Rating, b: Rating, winner: Side | 'draw'): Record<Side, Rating> | null {
    if (!this.counts(a, b)) return null;
    this.pairs.hit(pairKey(a, b));
    const after = (side: Side, mine: Rating, theirs: Rating): Rating => {
      const result = winner === 'draw' ? 'draw' : winner === side ? 'win' : 'lose';
      const next = {
        id: mine.id,
        mmr: mmrAfter(mine.mmr, theirs.mmr, result),
        played: mine.played + 1,
        wins: mine.wins + (result === 'win' ? 1 : 0),
      };
      this.today.set(next.id, next);
      return next;
    };
    this.roll();
    return { a: after('a', a, b), b: after('b', b, a) };
  }

  /** How many cards it remembers, for tests and health checks. */
  get size(): number {
    return this.today.size + this.yesterday.size;
  }

  private read(card: string): Rating | null {
    const [body, seal, ...rest] = card.split('.');
    if (!body || !seal || rest.length > 0) return null;
    const theirs = Buffer.from(seal, 'base64url');
    const ours = this.sign(body);
    if (theirs.length !== ours.length || !timingSafeEqual(theirs, ours)) return null;
    // Sealed by us, so the shape inside is ours too.
    const [id, mmr, played, wins] = JSON.parse(Buffer.from(body, 'base64url').toString()) as [
      string,
      number,
      number,
      number,
    ];
    return { id, mmr, played, wins };
  }

  private sign(body: string): Buffer {
    return createHmac('sha256', this.secret).update(body).digest();
  }

  private roll() {
    const now = Date.now();
    if (now < this.dayEnds) return;
    this.yesterday = now < this.dayEnds + DAY ? this.today : new Map();
    this.today = new Map();
    this.dayEnds = now + DAY;
  }
}

const pairKey = (a: Rating, b: Rating) => [a.id, b.id].sort().join(' ');
