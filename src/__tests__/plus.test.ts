import { describe, expect, it } from '@jest/globals';

import appConfig from '../../app.json';
import eas from '../../eas.json';

import { RIVALS } from '@/duel/rules';
import { BODY_ART, GLASSES_ART, HAIR_ART, HAT_ART } from '@/components/student/art';
import {
  HAIR_COLORS,
  PLAIN_LOOK,
  PLUS_LOOKS,
  SCHOOL_COLORS,
  SHOE_COLORS,
  SKIN_COLORS,
  SLOTS,
  STUDENTS,
  WARDROBE,
  wearable,
} from '@/student/wardrobe';
import {
  FREE_LANDS,
  PLUS_COUNTS,
  alreadyOpened,
  canDuel,
  canEnterLand,
  canPlayLevel,
  countedLands,
  toughestRival,
  whereNext,
  type Access,
} from '@/plus/access';
import {
  NOT_OWNED,
  PLUS_PRODUCT_ID,
  REMOVE_AFTER_MS,
  applyStoreAnswer,
  hasPlus,
  readPurchases,
} from '@/plus/entitlement';
import { CHAPTERS, STORY_CHAPTERS, getLevel } from '@/story/chapters';
import type { StarMap } from '@/story/rules';

const free: Access = { plus: false, keptLands: [], keptRivals: [] };
const plus: Access = { ...free, plus: true };
const cleared = (...lands: string[]): StarMap =>
  Object.fromEntries(CHAPTERS.filter((c) => lands.includes(c.id)).flatMap((c) => c.levels.map((l) => [l.id, 2])));
const ALL_STORY = STORY_CHAPTERS.map((c) => c.id);

describe('what is part of Plus', () => {
  it('keeps the promised free lands and rivals free', () => {
    expect(CHAPTERS.filter((c) => canEnterLand(free, c.id)).map((c) => c.id)).toEqual(['meadow', 'falls']);
    expect(canDuel(free, 'smudge', {})).toBe(true);
    expect(canDuel(free, 'splash', { smudge: 1 })).toBe(true);
    expect(canDuel(free, 'echo', { smudge: 1, splash: 9 })).toBe(false);
  });

  it('opens everything with Plus, but levels are still earned in order', () => {
    expect(CHAPTERS.every((c) => canEnterLand(plus, c.id))).toBe(true);
    const caves = getLevel('caves-1')!;
    expect(canPlayLevel(plus, caves, {})).toBe(false);
    expect(canPlayLevel(plus, caves, cleared('meadow', 'falls'))).toBe(true);
    expect(canPlayLevel(free, caves, cleared('meadow', 'falls'))).toBe(false);
    // The first bonus level is playable the moment someone has Plus.
    expect(canPlayLevel(plus, getLevel('fiesta-1')!, {})).toBe(true);
    expect(canPlayLevel(free, getLevel('fiesta-1')!, {})).toBe(false);
  });

  it('counts what the Plus screen promises', () => {
    expect(PLUS_COUNTS).toEqual({ lands: 5, levels: 40, bonusLands: 2, rivals: 2 });
    expect(PLUS_LOOKS).toBe(24);
  });

  it('continues the story, then says Plus, then the bonus lands, then done', () => {
    expect(whereNext(free, {})).toMatchObject({ level: { id: 'meadow-1' }, state: 'play' });
    expect(whereNext(free, cleared('meadow', 'falls'))).toMatchObject({ level: { id: 'caves-1' }, state: 'plus' });
    expect(whereNext(plus, cleared('meadow', 'falls'))).toMatchObject({ level: { id: 'caves-1' }, state: 'play' });
    expect(whereNext(plus, cleared(...ALL_STORY))).toMatchObject({ level: { id: 'fiesta-1' }, state: 'play' });
    expect(whereNext(plus, cleared(...ALL_STORY, 'fiesta', 'lantern')).state).toBe('done');
    // Someone who kept every story land has nothing left to be sold on the map.
    expect(whereNext({ ...free, keptLands: ALL_STORY }, cleared(...ALL_STORY)).state).toBe('done');
  });

  it('carries on from the furthest level, then goes back for levels an update added behind the player', () => {
    // Someone who finished Rainbow Meadow and two levels of Number Falls when lands had five levels.
    const old = ['meadow-1', 'meadow-2', 'meadow-3', 'meadow-4', 'meadow-boss', 'falls-1', 'falls-2'];
    const stars: StarMap = Object.fromEntries(old.map((id) => [id, 1]));
    expect(whereNext(free, stars)).toMatchObject({ level: { id: 'falls-3' }, state: 'play' });
    // With the free lands' ends reached, the new levels come before any mention of Plus.
    const further = { ...stars, 'falls-3': 1, 'falls-4': 1, 'falls-boss': 1 };
    expect(whereNext(free, further)).toMatchObject({ level: { id: 'meadow-5' }, state: 'play' });
  });

  it('only counts bonus stars for people who can earn them', () => {
    expect(countedLands(free)).toHaveLength(5);
    expect(countedLands(plus)).toHaveLength(7);
  });

  it('suggests the toughest rival the player can really meet', () => {
    const wins = { smudge: 1, splash: 1, echo: 1 };
    expect(toughestRival(free, wins).id).toBe('splash');
    expect(toughestRival(plus, wins).id).toBe('jumble');
    expect(toughestRival(free, {}).id).toBe('smudge');
  });
});

describe('players from before Plus', () => {
  it('keep every land and rival they had opened', () => {
    const kept = alreadyOpened(cleared('meadow', 'falls'), { smudge: 1, splash: 2 });
    expect(kept).toEqual({ keptLands: ['caves'], keptRivals: ['echo'] });
    const access = { ...free, ...kept };
    expect(canEnterLand(access, 'caves')).toBe(true);
    expect(canEnterLand(access, 'peaks')).toBe(false);
    expect(canDuel(access, 'echo', { smudge: 1, splash: 2 })).toBe(true);
  });

  it('get nothing extra when they had not reached the Plus parts, and never the new lands', () => {
    expect(alreadyOpened({}, {})).toEqual({ keptLands: [], keptRivals: [] });
    const all = alreadyOpened(cleared(...ALL_STORY), Object.fromEntries(RIVALS.map((r) => [r.id, 1])));
    expect(all.keptLands).toEqual(['caves', 'peaks', 'castle']);
    expect(all.keptRivals).toEqual(['echo', 'jumble']);
  });
});

describe('owning Plus', () => {
  const T = 1_000_000;
  const owned = applyStoreAnswer(NOT_OWNED, 'owned', T);
  const release = { dev: false, openBuild: false };

  it('reads only finished payments for the right product', () => {
    expect(readPurchases([{ productId: PLUS_PRODUCT_ID, purchaseState: 'purchased' }])).toBe('owned');
    expect(readPurchases([{ productId: PLUS_PRODUCT_ID, purchaseState: 'pending' }])).toBe('pending');
    expect(readPurchases([{ productId: PLUS_PRODUCT_ID, purchaseState: 'unknown' }])).toBe('none');
    expect(readPurchases([{ productId: 'something_else', purchaseState: 'purchased' }])).toBe('none');
    expect(readPurchases([])).toBe('none');
  });

  it('never locks out a buyer because the store cannot be reached', () => {
    expect(applyStoreAnswer(owned, 'unavailable', T * 1e6)).toEqual(owned);
  });

  it('does not open Plus for a payment that is still pending', () => {
    const waiting = applyStoreAnswer(NOT_OWNED, 'pending', T);
    expect(waiting).toMatchObject({ owned: false, pending: true });
    expect(applyStoreAnswer(waiting, 'owned', T + 1)).toMatchObject({ owned: true, pending: false });
    expect(applyStoreAnswer(waiting, 'none', T + 1)).toMatchObject({ owned: false, pending: false });
  });

  it('removes Plus only after the store has said so for a full day', () => {
    const once = applyStoreAnswer(owned, 'none', T);
    expect(once).toMatchObject({ owned: true, missingSince: T });
    expect(applyStoreAnswer(once, 'none', T + REMOVE_AFTER_MS - 1).owned).toBe(true);
    expect(applyStoreAnswer(once, 'none', T + REMOVE_AFTER_MS).owned).toBe(false);
    // One good answer in between clears the doubt.
    expect(applyStoreAnswer(once, 'owned', T + 5).missingSince).toBeNull();
  });

  it('ignores the developer preview in a release build', () => {
    const preview = { owned: true, source: 'preview' as const };
    expect(hasPlus(preview, { dev: true, openBuild: false })).toBe(true);
    expect(hasPlus(preview, release)).toBe(false);
    expect(hasPlus(owned, release)).toBe(true);
    expect(hasPlus(NOT_OWNED, release)).toBe(false);
  });

  it('never ships a store build with Plus open for everyone', () => {
    expect(JSON.stringify(eas.build.production)).not.toContain('PLUS_OPEN');
    expect(eas.build.preview.env.EXPO_PUBLIC_PLUS_OPEN).toBe('1');
  });

  it('asks for no microphone', () => {
    const { android } = appConfig.expo;
    expect(android.permissions).not.toContain('android.permission.RECORD_AUDIO');
    expect(android.blockedPermissions).toContain('android.permission.RECORD_AUDIO');
  });
});

describe('wardrobe', () => {
  it('has a free starting look in every slot and no repeated names', () => {
    for (const s of SLOTS) {
      expect(WARDROBE[s].find((l) => l.id === PLAIN_LOOK[s])?.free).toBe(true);
      expect(new Set(WARDROBE[s].map((l) => l.id)).size).toBe(WARDROBE[s].length);
    }
  });

  it('falls back to a free look without Plus, and to the plain student for unknown pieces', () => {
    const fancy = { ...PLAIN_LOOK, hat: 'crown', glasses: 'round', color: 'mint', shoes: 'night' };
    expect(wearable(fancy, true)).toEqual(fancy);
    expect(wearable(fancy, false)).toEqual({ ...PLAIN_LOOK, glasses: 'round' });
    expect(wearable({ hat: 'nope', glasses: 7 }, true)).toEqual(PLAIN_LOOK);
  });

  it('never asks for Plus for who you are', () => {
    for (const s of ['wears', 'skin', 'hair', 'hairColor'] as const) {
      for (const look of WARDROBE[s]) {
        expect(look.free).toBe(true);
        expect(wearable({ [s]: look.id }, false)[s]).toBe(look.id);
      }
    }
    for (const { look } of STUDENTS) expect(wearable(look, false)).toMatchObject(look);
  });

  it('keeps an outfit from before there were students, and fills in the rest', () => {
    const old = { hat: 'party', glasses: 'round', color: 'pink', shoes: 'coral' };
    expect(wearable(old, false)).toEqual({ ...PLAIN_LOOK, hat: 'party', glasses: 'round', shoes: 'coral' });
  });

  it('has a picture or a color for every look', () => {
    const drawn = {
      hat: { none: 0, ...HAT_ART },
      glasses: { none: 0, ...GLASSES_ART },
      color: SCHOOL_COLORS,
      shoes: SHOE_COLORS,
      wears: BODY_ART,
      skin: SKIN_COLORS,
      hair: HAIR_ART,
      hairColor: HAIR_COLORS,
    };
    for (const s of SLOTS) expect(Object.keys(drawn[s]).sort()).toEqual(WARDROBE[s].map((l) => l.id).sort());
  });
});

it('lists only real lands as free', () => {
  expect(FREE_LANDS.every((id) => STORY_CHAPTERS.some((c) => c.id === id))).toBe(true);
});
