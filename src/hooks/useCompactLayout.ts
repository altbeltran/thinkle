import { useWindowDimensions } from 'react-native';

/**
 * How much vertical room the game screens have.
 *  - compact: shorter than most modern phones (< 900 pt) — trim the biggest controls.
 *  - short:   small phones like the iPhone SE (< 720 pt) — tighten every gap so a
 *             timed round never needs scrolling.
 */
export function useCompactLayout() {
  const { height } = useWindowDimensions();
  return { compact: height < 900, short: height < 720 };
}
