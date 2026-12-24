import { noFriends, readFriends, type Friends } from '@/monsters/friends';
import { TOP_CASTLE } from './castle';
import { noResearch, readResearch, type Research } from './lab';
import { emptyBoard, readBoard, type QuestBoard } from './quests';
import { emptyWallet, readWallet, type Wallet } from './resources';
import { readLevels, startLevels, type Levels } from './upgrades';
import { readDecorations, type DecorationId, type Placed } from './workshop';

/** Everything the app remembers about a player's village. */
export interface Village {
  /** True once the village has been given its starting resources. */
  founded: boolean;
  castle: number;
  wallet: Wallet;
  /** When the last paid round finished, so that no round is ever paid twice. */
  lastRoundAt: number;
  levels: Levels;
  research: Research;
  made: DecorationId[];
  placed: Placed;
  quests: QuestBoard;
  monsters: Friends;
}

export const emptyVillage = (): Village => ({
  founded: false,
  castle: 1,
  wallet: emptyWallet(),
  lastRoundAt: 0,
  levels: startLevels(),
  research: noResearch(),
  made: [],
  placed: {},
  quests: emptyBoard(),
  monsters: noFriends(),
});

const number = (v: unknown, otherwise: number) => (typeof v === 'number' && Number.isFinite(v) ? v : otherwise);

/** A safe village from a save or a backup file, whatever state it is in. Anything an older app didn't save starts new. */
export function readVillage(from: unknown): Village {
  const v = from && typeof from === 'object' ? (from as Partial<Record<keyof Village, unknown>>) : {};
  return {
    founded: v.founded === true,
    castle: Math.min(Math.max(1, Math.floor(number(v.castle, 1))), TOP_CASTLE),
    wallet: readWallet(v.wallet),
    lastRoundAt: number(v.lastRoundAt, 0),
    levels: readLevels(v.levels),
    research: readResearch(v.research),
    ...readDecorations(v.made, v.placed),
    quests: readBoard(v.quests),
    monsters: readFriends(v.monsters),
  };
}

export const pickVillage = (v: Village): Village => ({
  founded: v.founded,
  castle: v.castle,
  wallet: v.wallet,
  lastRoundAt: v.lastRoundAt,
  levels: v.levels,
  research: v.research,
  made: v.made,
  placed: v.placed,
  quests: v.quests,
  monsters: v.monsters,
});
