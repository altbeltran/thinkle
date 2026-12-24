import { Image } from 'expo-image';

import type { ResourceId } from '@/world/resources';
import { RESOURCE_ART } from './art';

/** The picture of a resource. Its name or amount is always written beside it. */
export function ResourceIcon({ id, size = 24 }: { id: ResourceId; size?: number }) {
  return (
    <Image
      source={RESOURCE_ART[id]}
      style={{ width: size, height: size }}
      contentFit="contain"
      accessible={false}
      alt=""
    />
  );
}
