import { View } from 'react-native';
import Svg, { Circle, Path, Polygon, Rect } from 'react-native-svg';

import type { ColorSymbol as SymbolKind } from '@/games/colors';

/** Small shape drawn on colors when "Color helper symbols" is on. */
export function ColorSymbol({
  symbol,
  size = 18,
  color = '#FFFFFF',
}: {
  symbol: SymbolKind;
  size?: number;
  color?: string;
}) {
  const props = { fill: color, stroke: 'rgba(48,48,71,0.55)', strokeWidth: 1.5 };
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Svg width={size} height={size} viewBox="0 0 24 24">
        {symbol === 'circle' && <Circle cx={12} cy={12} r={8} {...props} />}
        {symbol === 'square' && <Rect x={4} y={4} width={16} height={16} rx={2} {...props} />}
        {symbol === 'triangle' && <Polygon points="12,3 21,20 3,20" {...props} />}
        {symbol === 'diamond' && <Polygon points="12,2 22,12 12,22 2,12" {...props} />}
        {symbol === 'hexagon' && <Polygon points="7,3 17,3 22,12 17,21 7,21 2,12" {...props} />}
        {symbol === 'star' && (
          <Polygon points="12,2 14.9,8.6 22,9.3 16.6,14 18.2,21 12,17.3 5.8,21 7.4,14 2,9.3 9.1,8.6" {...props} />
        )}
        {symbol === 'heart' && (
          <Path
            d="M12 21 C5 15.5 2 12 2 8.2 C2 5.3 4.3 3 7.1 3 C9.1 3 10.9 4.2 12 6 C13.1 4.2 14.9 3 16.9 3 C19.7 3 22 5.3 22 8.2 C22 12 19 15.5 12 21 Z"
            {...props}
          />
        )}
      </Svg>
    </View>
  );
}
