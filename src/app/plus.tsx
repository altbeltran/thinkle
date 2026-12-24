import { router, type Href } from 'expo-router';
import { ChartColumn, Check, Heart, ListChecks, Map, Shirt, Swords, type LucideIcon } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { Student } from '@/components/Student';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { IconBubble } from '@/components/ui/IconBubble';
import { LinkRow } from '@/components/ui/LinkRow';
import { PageHeader } from '@/components/ui/PageHeader';
import { Screen } from '@/components/ui/Screen';
import { usePlusPurchase } from '@/hooks/usePlusPurchase';
import { PLUS_LOOKS } from '@/student/wardrobe';
import { PLUS_COUNTS } from '@/plus/access';
import { MAX_WORKOUTS } from '@/progression/myWorkouts';
import { useEntitlements, useHasPlus } from '@/store/entitlements';
import { useOutfit } from '@/store/wardrobe';
import { colors, fonts, spacing, type Hue } from '@/theme/tokens';

const PERKS: { icon: LucideIcon; hue: Hue; title: string; body: string; href: Href; openBody: string }[] = [
  {
    icon: Map,
    hue: 'coral',
    title: `${PLUS_COUNTS.lands} more story lands`,
    body: `${PLUS_COUNTS.levels} new levels. Fiesta Land opens right away and leads to Lantern Bay, with jeepney fares, sari-sari sums and a moon-eating dragon.`,
    href: '/story',
    openBody: 'Fiesta Land is open and waiting.',
  },
  {
    icon: Swords,
    hue: 'peach',
    title: `${PLUS_COUNTS.rivals} tougher rivals`,
    body: 'Duel Echo the Sharp and Count Jumble the Champion.',
    href: '/rivals',
    openBody: 'Duel Echo and Count Jumble.',
  },
  {
    icon: Shirt,
    hue: 'grape',
    title: `${PLUS_LOOKS} new looks`,
    body: 'Hats, glasses, colors and shoes. All yours at once, with nothing random. Try any of them on first.',
    href: '/wardrobe',
    openBody: 'Hats, glasses, colors and shoes.',
  },
  {
    icon: ListChecks,
    hue: 'sky',
    title: 'My workout',
    body: `Build up to ${MAX_WORKOUTS} workouts from your favorite games and play them back to back.`,
    href: '/my-workout',
    openBody: 'Build one from your favorite games.',
  },
  {
    icon: ChartColumn,
    hue: 'mint',
    title: 'Full history',
    body: 'See every round you’ve played and how you’re doing week by week.',
    href: '/history',
    openBody: 'Every round, week by week.',
  },
];

export default function Plus() {
  const owned = useHasPlus();
  return owned ? <Owned /> : <Offer />;
}

function Offer() {
  const pending = useEntitlements((s) => s.pending);
  const look = useOutfit();
  const { price, busy, message, buy, restore, retryPrice } = usePlusPurchase({ wantPrice: true });

  return (
    <Screen
      contentStyle={{ gap: spacing.md }}
      footer={
        <View style={{ gap: spacing.xs }}>
          {message || pending ? (
            <AppText variant="label" center accessibilityLiveRegion="polite">
              {message ?? 'Your payment is still being confirmed. Plus opens by itself once it is.'}
            </AppText>
          ) : null}
          {price === null ? (
            <>
              <AppText variant="caption" center color={colors.textMuted}>
                Plus can’t be bought here right now. It needs internet and the app store.
              </AppText>
              <Button label="Check again" variant="secondary" size="md" onPress={() => void retryPrice()} fullWidth />
            </>
          ) : (
            <Button
              label={busy === 'buy' ? 'Opening the store…' : price ? `Get Plus for ${price}` : 'Checking the price…'}
              onPress={() => void buy()}
              disabled={!price || busy !== null || pending}
              accessibilityHint="Opens the app store to confirm. Nothing is charged before that."
              fullWidth
            />
          )}
          <Button
            label={busy === 'restore' ? 'Looking for your purchase…' : 'I already bought Plus'}
            variant="ghost"
            size="md"
            disabled={busy !== null}
            onPress={() => void restore()}
            fullWidth
          />
          {__DEV__ ? (
            <Button
              label="Preview Plus (developers only)"
              variant="ghost"
              size="md"
              onPress={() => useEntitlements.getState().setPreview(true)}
              fullWidth
            />
          ) : null}
        </View>
      }>
      <PageHeader title="Thinkle Plus" />
      <View style={styles.hero}>
        <Student
          mood="excited"
          size={124}
          outfit={{ ...look, hat: 'salakot', glasses: 'shades', color: 'lavender', shoes: 'sunshine' }}
        />
        <View style={{ flex: 1, gap: 4 }}>
          <AppText variant="heading" style={{ fontFamily: fonts.black }}>
            More Thinkle, for good
          </AppText>
          <AppText color={colors.textMuted}>
            Pay once and keep it. No subscription, no ads, and it works offline.
          </AppText>
        </View>
      </View>

      <Card style={{ gap: spacing.md }}>
        {PERKS.map((p) => (
          <View key={p.title} style={styles.perk} accessible accessibilityLabel={`${p.title}. ${p.body}`}>
            <IconBubble icon={p.icon} hue={p.hue} size={40} />
            <View style={{ flex: 1 }}>
              <AppText variant="label" style={{ fontFamily: fonts.black }}>
                {p.title}
              </AppText>
              <AppText variant="caption" color={colors.textMuted}>
                {p.body}
              </AppText>
            </View>
          </View>
        ))}
      </Card>

      <Card hue="mint" tone="tint" style={{ gap: spacing.xs, padding: spacing.md }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
          <Check size={18} color={colors.success} strokeWidth={3} />
          <AppText variant="label" style={{ flex: 1, fontFamily: fonts.black }}>
            Always free
          </AppText>
        </View>
        <AppText variant="caption" color={colors.textMuted}>
          All 7 games at every difficulty, as many rounds as you like, the daily workout and challenge, story lands 1
          and 2, two rivals, every ability and badge, and backups.
        </AppText>
      </Card>

      <AppText variant="caption" color={colors.textMuted}>
        This is a real purchase, so kids, please ask a grown-up first. On a new phone, sign in to the same store account
        and Plus comes back. Your progress moves with a backup file from Settings.
      </AppText>
    </Screen>
  );
}

function Owned() {
  const source = useEntitlements((s) => s.source);
  return (
    <Screen contentStyle={{ gap: spacing.md }}>
      <PageHeader title="Thinkle Plus" />
      <Card hue="lavender" tone="tint" style={{ alignItems: 'center', gap: 4 }}>
        <Student mood="excited" size={150} />
        <AppText variant="heading" center style={{ fontFamily: fonts.black }}>
          You have Plus. Salamat!
        </AppText>
        <AppText center color={colors.textMuted}>
          You helped a small team keep Thinkle free of ads.
        </AppText>
      </Card>
      <Card padded={false}>
        {PERKS.map((p, i) => (
          <LinkRow
            key={p.title}
            icon={p.icon}
            hue={p.hue}
            title={p.title}
            body={p.openBody}
            divider={i > 0}
            onPress={() => (p.href === '/story' ? router.dismissTo('/story') : router.push(p.href))}
          />
        ))}
      </Card>
      <View style={styles.thanks}>
        <Heart size={16} color={colors.textMuted} />
        <AppText variant="caption" color={colors.textMuted}>
          Yours for good on this store account.
        </AppText>
      </View>
      {__DEV__ && source === 'preview' ? (
        <Button
          label="Turn off the preview (developers only)"
          variant="ghost"
          size="md"
          onPress={() => useEntitlements.getState().setPreview(false)}
        />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  perk: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  thanks: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
});
