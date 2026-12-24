import { LEVEL_REWARDS, type AbilityKit } from '@/progression/abilities';
import { isOpen } from './buildings';
import { offer, pay, type Amounts, type Offer, type Wallet } from './resources';

/**
 * The Research Lab makes abilities last longer. Abilities only exist in Rush, which is always played
 * alone, so research can never help anyone in a duel or a match against people.
 */
export type ResearchId = 'boost' | 'freeze' | 'calm';
/** How many steps of each project are finished. */
export type Research = Record<ResearchId, number>;

/** What one step adds, in seconds. */
const SECONDS: Record<ResearchId, number> = { boost: 1, freeze: 1, calm: 3 };
/** The same three prices for every project. */
const PRICES: readonly Amounts[] = [
  { stone: 80, crystal: 80 },
  { stone: 140, crystal: 160 },
  { gold: 120, stone: 220, crystal: 260 },
];
export const RESEARCH_STEPS = PRICES.length;

export const PROJECTS: readonly { id: ResearchId; name: string; what: string; playerLevel: number }[] = (
  [
    { id: 'boost', name: 'Time Boost', what: 'Adds' },
    { id: 'freeze', name: 'Freeze', what: 'Stops time for' },
    { id: 'calm', name: 'Calm Clock', what: 'Lasts' },
  ] as const
).map((p) => ({ ...p, playerLevel: LEVEL_REWARDS.find((r) => r.ability === p.id)!.level }));

export const noResearch = (): Research => ({ boost: 0, freeze: 0, calm: 0 });

/** The abilities someone has, with their research added. Never opens an ability they don't have. */
export function withResearch(kit: AbilityKit, research: Research): AbilityKit {
  const extra = (id: ResearchId) => research[id] * SECONDS[id] * 1000;
  return {
    ...kit,
    boostMs: kit.boostMs + extra('boost'),
    freezeMs: kit.freezeMs + extra('freeze'),
    calmMs: kit.calmMs + extra('calm'),
  };
}

export interface NextResearch extends Offer {
  step: number;
  /** Seconds this step adds. */
  seconds: number;
}

/** The next step of a project, or null when it is finished. */
export function nextResearch(id: ResearchId, research: Research, wallet: Wallet): NextResearch | null {
  const price = PRICES[research[id]];
  return price ? { ...offer(wallet, price), step: research[id] + 1, seconds: SECONDS[id] } : null;
}

type Has = { research: Research; castle: number; wallet: Wallet };

/** Pays for and finishes the next step. `playerLevel` must have opened the ability. */
export function study(id: ResearchId, playerLevel: number, v: Has): Pick<Has, 'research' | 'wallet'> | null {
  const project = PROJECTS.find((p) => p.id === id)!;
  if (!isOpen('lab', v.castle) || playerLevel < project.playerLevel) return null;
  const next = nextResearch(id, v.research, v.wallet);
  const wallet = next && pay(v.wallet, next.price);
  return wallet ? { research: { ...v.research, [id]: next.step }, wallet } : null;
}

/** Safe research from a save or a backup file. */
export function readResearch(from: unknown): Research {
  const r = from && typeof from === 'object' ? (from as Record<string, unknown>) : {};
  const steps = (id: ResearchId) => {
    const n = r[id];
    return typeof n === 'number' && Number.isFinite(n) ? Math.min(Math.max(0, Math.floor(n)), RESEARCH_STEPS) : 0;
  };
  return { boost: steps('boost'), freeze: steps('freeze'), calm: steps('calm') };
}
