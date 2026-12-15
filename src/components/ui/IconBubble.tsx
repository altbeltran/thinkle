import type { LucideIcon } from 'lucide-react-native';
import { View } from 'react-native';

import { palette, type Hue } from '@/theme/tokens';

export function IconBubble({
  icon: Icon,
  hue = 'lavender',
  size = 44,
  filled = false,
}: {
  icon: LucideIcon;
  hue?: Hue;
  size?: number;
  filled?: boolean;
}) {
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.36,
        backgroundColor: filled ? palette[hue].base : palette[hue].soft,
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      <Icon size={size * 0.5} color={filled ? '#FFFFFF' : palette[hue].deep} strokeWidth={2.4} />
    </View>
  );
}
