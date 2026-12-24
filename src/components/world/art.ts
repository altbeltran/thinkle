import type { BuildingId } from '@/world/buildings';
import type { ResourceId } from '@/world/resources';
import type { Levels } from '@/world/upgrades';
import type { DecorationId } from '@/world/workshop';

/**
 * The village pictures. They are drawn by tools/village-art, and the sizes here match its pictures.mjs:
 * w and h in points, and (x, y) is where the ground spot is inside the picture.
 */
export interface Art {
  source: number;
  w: number;
  h: number;
  x: number;
  y: number;
  /** Only the lit windows and lamps, for after dark. */
  night?: number;
}

/** Points for one unit in the drawing scenes. */
const SCALE = 60;
function art(source: number, w: number, h: number, up: number, night?: number): Art {
  return { source, w, h, x: w / 2, y: h / 2 + up * SCALE, night };
}

/** Buildings that change as they grow have one picture for each level. */
const BUILDINGS: Record<BuildingId, readonly Art[]> = {
  castle: [
    art(
      require('@/assets/images/world/castle-1.webp'),
      210,
      250,
      1.18,
      require('@/assets/images/world/castle-1-night.webp'),
    ),
    art(
      require('@/assets/images/world/castle-2.webp'),
      210,
      250,
      1.18,
      require('@/assets/images/world/castle-2-night.webp'),
    ),
    art(
      require('@/assets/images/world/castle-3.webp'),
      210,
      250,
      1.18,
      require('@/assets/images/world/castle-3-night.webp'),
    ),
    art(
      require('@/assets/images/world/castle-4.webp'),
      210,
      250,
      1.18,
      require('@/assets/images/world/castle-4-night.webp'),
    ),
    art(
      require('@/assets/images/world/castle-5.webp'),
      210,
      250,
      1.18,
      require('@/assets/images/world/castle-5-night.webp'),
    ),
  ],
  academy: [
    art(
      require('@/assets/images/world/academy-1.webp'),
      150,
      180,
      0.86,
      require('@/assets/images/world/academy-1-night.webp'),
    ),
    art(
      require('@/assets/images/world/academy-2.webp'),
      150,
      180,
      0.86,
      require('@/assets/images/world/academy-2-night.webp'),
    ),
    art(
      require('@/assets/images/world/academy-3.webp'),
      150,
      180,
      0.86,
      require('@/assets/images/world/academy-3-night.webp'),
    ),
    art(
      require('@/assets/images/world/academy-4.webp'),
      150,
      180,
      0.86,
      require('@/assets/images/world/academy-4-night.webp'),
    ),
  ],
  mine: [
    art(
      require('@/assets/images/world/mine-1.webp'),
      150,
      170,
      0.74,
      require('@/assets/images/world/mine-1-night.webp'),
    ),
    art(
      require('@/assets/images/world/mine-2.webp'),
      150,
      170,
      0.74,
      require('@/assets/images/world/mine-2-night.webp'),
    ),
    art(
      require('@/assets/images/world/mine-3.webp'),
      150,
      170,
      0.74,
      require('@/assets/images/world/mine-3-night.webp'),
    ),
  ],
  arena: [
    art(require('@/assets/images/world/arena.webp'), 160, 160, 0.55, require('@/assets/images/world/arena-night.webp')),
  ],
  sanctuary: [
    art(
      require('@/assets/images/world/sanctuary.webp'),
      150,
      170,
      0.74,
      require('@/assets/images/world/sanctuary-night.webp'),
    ),
  ],
  workshop: [
    art(
      require('@/assets/images/world/workshop.webp'),
      150,
      170,
      0.74,
      require('@/assets/images/world/workshop-night.webp'),
    ),
  ],
  hall: [
    art(require('@/assets/images/world/hall.webp'), 160, 180, 0.86, require('@/assets/images/world/hall-night.webp')),
  ],
  garden: [
    art(
      require('@/assets/images/world/garden.webp'),
      150,
      160,
      0.6,
      require('@/assets/images/world/garden-night.webp'),
    ),
  ],
  market: [
    art(
      require('@/assets/images/world/market.webp'),
      150,
      170,
      0.76,
      require('@/assets/images/world/market-night.webp'),
    ),
  ],
  lab: [
    art(require('@/assets/images/world/lab.webp'), 150, 180, 0.86, require('@/assets/images/world/lab-night.webp')),
  ],
};

/** How a building looks now: the castle by its own level, and others by theirs. */
export function buildingArt(id: BuildingId, castle: number, levels: Levels): Art {
  const looks = BUILDINGS[id];
  const level = id === 'castle' ? castle : id === 'academy' || id === 'mine' ? levels[id] : 1;
  return looks[Math.min(level, looks.length) - 1];
}

export const DECORATION_ART: Record<DecorationId, Art> = {
  flowers: art(require('@/assets/images/world/decor-flowers.webp'), 90, 110, 0.6),
  bench: art(require('@/assets/images/world/decor-bench.webp'), 90, 110, 0.6),
  lamp: art(
    require('@/assets/images/world/decor-lamp.webp'),
    90,
    110,
    0.6,
    require('@/assets/images/world/decor-lamp-night.webp'),
  ),
  mushrooms: art(
    require('@/assets/images/world/decor-mushrooms.webp'),
    90,
    110,
    0.6,
    require('@/assets/images/world/decor-mushrooms-night.webp'),
  ),
  picnic: art(require('@/assets/images/world/decor-picnic.webp'), 90, 110, 0.6),
  windmill: art(
    require('@/assets/images/world/decor-windmill.webp'),
    90,
    110,
    0.6,
    require('@/assets/images/world/decor-windmill-night.webp'),
  ),
  telescope: art(require('@/assets/images/world/decor-telescope.webp'), 90, 110, 0.6),
  fountain: art(require('@/assets/images/world/decor-fountain.webp'), 90, 110, 0.6),
  balloon: art(
    require('@/assets/images/world/decor-balloon.webp'),
    90,
    110,
    0.6,
    require('@/assets/images/world/decor-balloon-night.webp'),
  ),
  rocket: art(
    require('@/assets/images/world/decor-rocket.webp'),
    90,
    110,
    0.6,
    require('@/assets/images/world/decor-rocket-night.webp'),
  ),
  rainbow: art(require('@/assets/images/world/decor-rainbow.webp'), 90, 110, 0.6),
  statue: art(require('@/assets/images/world/decor-statue.webp'), 90, 110, 0.6),
};

export const LAND = {
  home: art(require('@/assets/images/world/island.webp'), 476, 350, -0.76),
  park: art(require('@/assets/images/world/park.webp'), 476, 330, -0.6),
  'islet-1': art(require('@/assets/images/world/islet-1.webp'), 216, 200, -0.36),
  'islet-2': art(require('@/assets/images/world/islet-2.webp'), 216, 200, -0.36),
  'islet-3': art(require('@/assets/images/world/islet-3.webp'), 216, 200, -0.36),
  'islet-4': art(require('@/assets/images/world/islet-4.webp'), 216, 200, -0.36),
  'islet-5': art(require('@/assets/images/world/islet-5.webp'), 216, 200, -0.36),
  'islet-6': art(require('@/assets/images/world/islet-6.webp'), 216, 200, -0.36),
  'islet-7': art(require('@/assets/images/world/islet-7.webp'), 216, 200, -0.36),
  fog: art(require('@/assets/images/world/fog.webp'), 240, 206, 0.4),
  stones: art(require('@/assets/images/world/stones.webp'), 110, 80, 0),
  'cloud-1': art(require('@/assets/images/world/cloud-1.webp'), 160, 90, 0.2),
  'cloud-2': art(require('@/assets/images/world/cloud-2.webp'), 160, 90, 0.2),
  'cloud-3': art(require('@/assets/images/world/cloud-3.webp'), 160, 90, 0.2),
} satisfies Record<string, Art>;

export const RESOURCE_ART: Record<ResourceId, number> = {
  gold: require('@/assets/images/world/resource-gold.webp'),
  wood: require('@/assets/images/world/resource-wood.webp'),
  stone: require('@/assets/images/world/resource-stone.webp'),
  crystal: require('@/assets/images/world/resource-crystal.webp'),
};
