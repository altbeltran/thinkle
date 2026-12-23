import type { MonsterIcon } from '@/story/chapters';

/** Badge art for each monster: full color once free of the Muddle, foggy gray while Muddled. */
export const MONSTER_ICONS: Record<MonsterIcon, { happy: number; muddled: number }> = {
  pig: {
    happy: require('@/assets/images/monsters/pig.webp'),
    muddled: require('@/assets/images/monsters/pig-muddled.webp'),
  },
  hippo: {
    happy: require('@/assets/images/monsters/hippo.webp'),
    muddled: require('@/assets/images/monsters/hippo-muddled.webp'),
  },
  bear: {
    happy: require('@/assets/images/monsters/bear.webp'),
    muddled: require('@/assets/images/monsters/bear-muddled.webp'),
  },
  duck: {
    happy: require('@/assets/images/monsters/duck.webp'),
    muddled: require('@/assets/images/monsters/duck-muddled.webp'),
  },
  llama: {
    happy: require('@/assets/images/monsters/llama.webp'),
    muddled: require('@/assets/images/monsters/llama-muddled.webp'),
  },
  cheetah: {
    happy: require('@/assets/images/monsters/cheetah.webp'),
    muddled: require('@/assets/images/monsters/cheetah-muddled.webp'),
  },
  squirrel: {
    happy: require('@/assets/images/monsters/squirrel.webp'),
    muddled: require('@/assets/images/monsters/squirrel-muddled.webp'),
  },
  monkey: {
    happy: require('@/assets/images/monsters/monkey.webp'),
    muddled: require('@/assets/images/monsters/monkey-muddled.webp'),
  },
  owl: {
    happy: require('@/assets/images/monsters/owl.webp'),
    muddled: require('@/assets/images/monsters/owl-muddled.webp'),
  },
  penguin: {
    happy: require('@/assets/images/monsters/penguin.webp'),
    muddled: require('@/assets/images/monsters/penguin-muddled.webp'),
  },
  sloth: {
    happy: require('@/assets/images/monsters/sloth.webp'),
    muddled: require('@/assets/images/monsters/sloth-muddled.webp'),
  },
  panda: {
    happy: require('@/assets/images/monsters/panda.webp'),
    muddled: require('@/assets/images/monsters/panda-muddled.webp'),
  },
  koala: {
    happy: require('@/assets/images/monsters/koala.webp'),
    muddled: require('@/assets/images/monsters/koala-muddled.webp'),
  },
  lion: {
    happy: require('@/assets/images/monsters/lion.webp'),
    muddled: require('@/assets/images/monsters/lion-muddled.webp'),
  },
};
