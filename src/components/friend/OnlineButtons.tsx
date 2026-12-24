import { router } from 'expo-router';
import { Users, Zap, type LucideIcon } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { Chunky } from '@/components/ui/Chunky';
import { mmrText } from '@/components/rank/RankCard';
import { MATCH_URL } from '@/online/config';
import { useOnline } from '@/store/online';
import { fonts, palette, spacing, type Hue } from '@/theme/tokens';

/**
 * The two ways to play real people, side by side. Builds without a match server don't show them at all.
 * Home shows your MMR at the top already, so it leaves it out here.
 */
export function OnlineButtons({ showMmr = true }: { showMmr?: boolean }) {
  const rating = useOnline((s) => s.rating);
  if (!MATCH_URL) return null;
  return (
    <View style={styles.row}>
      <OnlineButton
        icon={Zap}
        hue="mint"
        label="Quick match"
        detail={showMmr && rating ? mmrText(rating.mmr) : 'Climb the ranks'}
        hint="Play a real person online"
        href="/quick"
      />
      <OnlineButton
        icon={Users}
        hue="grape"
        label="Play a friend"
        detail="By room code"
        hint="Play someone you know with a room code"
        href="/friend"
      />
    </View>
  );
}

function OnlineButton({
  icon: Icon,
  hue,
  label,
  detail,
  hint,
  href,
}: {
  icon: LucideIcon;
  hue: Hue;
  label: string;
  detail: string;
  hint: string;
  href: '/quick' | '/friend';
}) {
  return (
    <Chunky
      color={palette[hue].deep}
      accessibilityLabel={`${label}. ${detail}`}
      accessibilityHint={hint}
      onPress={() => router.push(href)}
      style={{ flex: 1 }}
      faceStyle={styles.button}>
      <Icon size={20} color="#FFFFFF" fill="#FFFFFF" strokeWidth={2.2} />
      <View style={{ flexShrink: 1 }}>
        <AppText variant="label" color="#FFFFFF" numberOfLines={1} style={{ fontFamily: fonts.black }}>
          {label}
        </AppText>
        <AppText variant="caption" color="#FFFFFF" numberOfLines={1} style={styles.detail}>
          {detail}
        </AppText>
      </View>
    </Chunky>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.sm },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minHeight: 48,
    paddingHorizontal: spacing.xs,
  },
  detail: { fontFamily: fonts.bold, fontSize: 12, lineHeight: 15 },
});
