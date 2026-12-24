import { StyleSheet, View } from 'react-native';

import { TIPS, isTip } from '@/guide/guide';
import { useGuide } from '@/store/guide';
import { spacing } from '@/theme/tokens';
import { GuideHint } from './GuideHint';

/** What a tab is for, said once: the first time a new player opens it. Closing it, or opening another tab, is enough. */
export function TabTip({ tab }: { tab: string }) {
  const tips = useGuide((s) => s.tips);
  if (!isTip(tab) || !tips.includes(tab)) return null;
  return (
    <View style={styles.tip}>
      <GuideHint text={TIPS[tab]} closeLabel="Got it" onClose={() => useGuide.getState().tipSeen(tab)} />
    </View>
  );
}

const styles = StyleSheet.create({ tip: { width: '100%', maxWidth: 520, marginBottom: spacing.xs } });
