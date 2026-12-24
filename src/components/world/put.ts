import type { Spot } from '@/world/map';
import type { Art } from './art';

/** Where a picture goes on the screen so that its ground spot lands on a spot of the map. */
export const put = (art: Art, at: Spot, scale: number) => ({
  left: (at.x - art.x) * scale,
  top: (at.y - art.y) * scale,
  width: art.w * scale,
  height: art.h * scale,
});
