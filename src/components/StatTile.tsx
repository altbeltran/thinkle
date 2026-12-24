import type { LucideIcon } from 'lucide-react-native';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { colors, fonts, type Hue } from '@/theme/tokens';
import { Card } from './ui/Card';
import { AppText } from './ui/AppText';
import { CountUp } from './ui/CountUp';
import { IconBubble } from './ui/IconBubble';

/** Splits "12" or "15/75" so the leading number can count up. */
function parseCount(value: string): { n: number; rest: string } | null {
  const m = /^(\d+)(\/\d+)?$/.exec(value);
  return m ? { n: Number(m[1]), rest: m[2] ?? '' } : null;
}

export interface StatTileProps {
  icon: LucideIcon;
  hue: Hue;
  value: string;
  label: string;
  /** Small and centered, to fit four in a row. */
  compact?: boolean;
}

export function StatTile({ icon, hue, value, label, compact }: StatTileProps) {
  const count = parseCount(value);
  const narrow = useWindowDimensions().width < 350;
  // Long ones, like 132/150, are a little smaller so they fit three in a row.
  const text = [{ fontFamily: fonts.black }, value.length > 5 && (narrow ? styles.longest : styles.long)];
  return (
    <Card
      hue={hue}
      tone="tint"
      elevated={false}
      style={
        compact
          ? { flexGrow: 1, flexBasis: '21%', alignItems: 'center', paddingVertical: 10, paddingHorizontal: 4, gap: 2 }
          : { flex: 1, padding: narrow ? 10 : 14, gap: 8 }
      }
      accessible
      accessibilityLabel={`${label}: ${value}`}>
      <IconBubble icon={icon} hue={hue} size={compact ? 28 : 36} filled />
      <View style={compact && { alignItems: 'center' }}>
        {count ? (
          <CountUp variant="heading" style={text} numberOfLines={1} value={count.n} suffix={count.rest} />
        ) : (
          <AppText variant="heading" style={text} numberOfLines={1} adjustsFontSizeToFit>
            {value}
          </AppText>
        )}
        <AppText
          variant="caption"
          center={compact}
          color={colors.textMuted}
          numberOfLines={2}
          style={(compact || narrow) && styles.small}>
          {label}
        </AppText>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  small: { fontSize: 12, lineHeight: 15 },
  long: { fontSize: 17 },
  longest: { fontSize: 15 },
});
