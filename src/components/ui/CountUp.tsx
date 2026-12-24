import { useEffect, useState } from 'react';
import type { StyleProp, TextStyle } from 'react-native';

import { useReduceMotion } from '@/hooks/useMotion';
import type { TypeVariant } from '@/theme/tokens';
import { AppText } from './AppText';

/**
 * Counts a number up from 0 for a satisfying reveal. Screen readers get the final
 * value straight away, and reduce motion shows it immediately.
 */
export function CountUp({
  value,
  durationMs = 900,
  style,
  variant,
  suffix = '',
  numberOfLines,
}: {
  value: number;
  durationMs?: number;
  style?: StyleProp<TextStyle>;
  variant?: TypeVariant;
  /** Static text after the number, e.g. "/75". */
  suffix?: string;
  numberOfLines?: number;
}) {
  const reduceMotion = useReduceMotion();
  const [shown, setShown] = useState(reduceMotion ? value : 0);

  useEffect(() => {
    if (reduceMotion) {
      const id = requestAnimationFrame(() => setShown(value));
      return () => cancelAnimationFrame(id);
    }
    const start = Date.now();
    let frame = requestAnimationFrame(function tick() {
      const p = Math.min(1, (Date.now() - start) / durationMs);
      // Ease out so the last few points land gently.
      setShown(Math.round(value * (1 - Math.pow(1 - p, 3))));
      if (p < 1) frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [value, durationMs, reduceMotion]);

  return (
    <AppText
      variant={variant}
      style={style}
      numberOfLines={numberOfLines}
      adjustsFontSizeToFit={numberOfLines === 1}
      accessibilityLabel={`${value}${suffix}`}>
      {shown}
      {suffix}
    </AppText>
  );
}
