import type { LucideIcon } from 'lucide-react-native';
import { View } from 'react-native';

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

export function StatTile({ icon, hue, value, label }: { icon: LucideIcon; hue: Hue; value: string; label: string }) {
  const count = parseCount(value);
  return (
    <Card
      hue={hue}
      tone="tint"
      elevated={false}
      style={{ flex: 1, padding: 14, gap: 8 }}
      accessible
      accessibilityLabel={`${label}: ${value}`}>
      <IconBubble icon={icon} hue={hue} size={36} filled />
      <View>
        {count ? (
          <CountUp
            variant="heading"
            style={{ fontFamily: fonts.black }}
            numberOfLines={1}
            value={count.n}
            suffix={count.rest}
          />
        ) : (
          <AppText variant="heading" style={{ fontFamily: fonts.black }} numberOfLines={1} adjustsFontSizeToFit>
            {value}
          </AppText>
        )}
        <AppText variant="caption" color={colors.textMuted} numberOfLines={2}>
          {label}
        </AppText>
      </View>
    </Card>
  );
}
