import { useState } from 'react';
import { Pressable, type StyleProp, type ViewStyle } from 'react-native';

import { Monster } from '@/components/story/Monster';
import { useMonsters } from '@/hooks/useMonsters';
import { haptic, playSound } from '@/lib/feedback';
import { getMonster } from '@/monsters/catalog';
import { friendOf } from '@/monsters/friends';

/** The creature who walks with you, cheering along. Nothing when nobody does. */
export function Companion({ size, style }: { size: number; style?: StyleProp<ViewStyle> }) {
  const { companion, friends } = useMonsters();
  const [hops, setHops] = useState(1);
  if (!companion) return null;
  const monster = getMonster(companion);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${monster.name}, your companion`}
      onPress={() => {
        playSound(monster.voice);
        haptic('tap');
        setHops((n) => n + 1);
      }}
      style={style}>
      <Monster
        monster={monster}
        mood="freed"
        look={friendOf(friends, companion).wears}
        size={size}
        hopKey={hops}
        ambience={false}
      />
    </Pressable>
  );
}
