import type { GlassesId, HairId, HatId, WearsId } from '@/student/wardrobe';

/** How the student and Mo feel. */
export type Mood = 'happy' | 'excited' | 'encouraging' | 'curious';
/** Mo can also be lost in the fog: gray and fast asleep. Only before the story begins. */
export type MoMood = Mood | 'lost';

/**
 * The student's pictures, drawn by our own tool (see tools/village-art). They all share one frame, so they are
 * stacked. Pictures of a part that changes color are plain white shapes for the app to color. `light` goes on
 * top of them: light, shade, the face, and everything that keeps its color.
 */
export interface BodyPictures {
  skin: number;
  uniform: number;
  bag: number;
  light: number;
}

export const BODY_ART: Record<WearsId, Record<Mood, BodyPictures>> = {
  shorts: {
    happy: {
      skin: require('@/assets/images/student/shorts-happy-skin.webp'),
      uniform: require('@/assets/images/student/shorts-happy-uniform.webp'),
      bag: require('@/assets/images/student/shorts-happy-bag.webp'),
      light: require('@/assets/images/student/shorts-happy-light.webp'),
    },
    excited: {
      skin: require('@/assets/images/student/shorts-excited-skin.webp'),
      uniform: require('@/assets/images/student/shorts-excited-uniform.webp'),
      bag: require('@/assets/images/student/shorts-excited-bag.webp'),
      light: require('@/assets/images/student/shorts-excited-light.webp'),
    },
    encouraging: {
      skin: require('@/assets/images/student/shorts-encouraging-skin.webp'),
      uniform: require('@/assets/images/student/shorts-encouraging-uniform.webp'),
      bag: require('@/assets/images/student/shorts-encouraging-bag.webp'),
      light: require('@/assets/images/student/shorts-encouraging-light.webp'),
    },
    curious: {
      skin: require('@/assets/images/student/shorts-curious-skin.webp'),
      uniform: require('@/assets/images/student/shorts-curious-uniform.webp'),
      bag: require('@/assets/images/student/shorts-curious-bag.webp'),
      light: require('@/assets/images/student/shorts-curious-light.webp'),
    },
  },
  skirt: {
    happy: {
      skin: require('@/assets/images/student/skirt-happy-skin.webp'),
      uniform: require('@/assets/images/student/skirt-happy-uniform.webp'),
      bag: require('@/assets/images/student/skirt-happy-bag.webp'),
      light: require('@/assets/images/student/skirt-happy-light.webp'),
    },
    excited: {
      skin: require('@/assets/images/student/skirt-excited-skin.webp'),
      uniform: require('@/assets/images/student/skirt-excited-uniform.webp'),
      bag: require('@/assets/images/student/skirt-excited-bag.webp'),
      light: require('@/assets/images/student/skirt-excited-light.webp'),
    },
    encouraging: {
      skin: require('@/assets/images/student/skirt-encouraging-skin.webp'),
      uniform: require('@/assets/images/student/skirt-encouraging-uniform.webp'),
      bag: require('@/assets/images/student/skirt-encouraging-bag.webp'),
      light: require('@/assets/images/student/skirt-encouraging-light.webp'),
    },
    curious: {
      skin: require('@/assets/images/student/skirt-curious-skin.webp'),
      uniform: require('@/assets/images/student/skirt-curious-uniform.webp'),
      bag: require('@/assets/images/student/skirt-curious-bag.webp'),
      light: require('@/assets/images/student/skirt-curious-light.webp'),
    },
  },
};

export const SHOES_ART: number = require('@/assets/images/student/shoes.webp');

export const HAIR_ART: Record<HairId, { shape: number; light: number }> = {
  tuft: {
    shape: require('@/assets/images/student/hair-tuft.webp'),
    light: require('@/assets/images/student/hair-tuft-light.webp'),
  },
  swept: {
    shape: require('@/assets/images/student/hair-swept.webp'),
    light: require('@/assets/images/student/hair-swept-light.webp'),
  },
  curls: {
    shape: require('@/assets/images/student/hair-curls.webp'),
    light: require('@/assets/images/student/hair-curls-light.webp'),
  },
  ponytail: {
    shape: require('@/assets/images/student/hair-ponytail.webp'),
    light: require('@/assets/images/student/hair-ponytail-light.webp'),
  },
  long: {
    shape: require('@/assets/images/student/hair-long.webp'),
    light: require('@/assets/images/student/hair-long-light.webp'),
  },
  buns: {
    shape: require('@/assets/images/student/hair-buns.webp'),
    light: require('@/assets/images/student/hair-buns-light.webp'),
  },
};

export const HAT_ART: Record<Exclude<HatId, 'none'>, number> = {
  party: require('@/assets/images/student/hat-party.webp'),
  beanie: require('@/assets/images/student/hat-beanie.webp'),
  cap: require('@/assets/images/student/hat-cap.webp'),
  salakot: require('@/assets/images/student/hat-salakot.webp'),
  crown: require('@/assets/images/student/hat-crown.webp'),
  headphones: require('@/assets/images/student/hat-headphones.webp'),
  chef: require('@/assets/images/student/hat-chef.webp'),
  flowers: require('@/assets/images/student/hat-flowers.webp'),
  wizard: require('@/assets/images/student/hat-wizard.webp'),
  bow: require('@/assets/images/student/hat-bow.webp'),
};

export const GLASSES_ART: Record<Exclude<GlassesId, 'none'>, number> = {
  round: require('@/assets/images/student/glasses-round.webp'),
  shades: require('@/assets/images/student/glasses-shades.webp'),
  stars: require('@/assets/images/student/glasses-stars.webp'),
  hearts: require('@/assets/images/student/glasses-hearts.webp'),
  hero: require('@/assets/images/student/glasses-hero.webp'),
};

export const MO_ART: Record<MoMood, number> = {
  happy: require('@/assets/images/student/mo-happy.webp'),
  excited: require('@/assets/images/student/mo-excited.webp'),
  encouraging: require('@/assets/images/student/mo-encouraging.webp'),
  curious: require('@/assets/images/student/mo-curious.webp'),
  lost: require('@/assets/images/student/mo-lost.webp'),
};
