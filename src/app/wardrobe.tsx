import { router } from 'expo-router';
import { Check, Sparkles } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { Student, StudentPicture, type Crop } from '@/components/Student';
import { StudentPicker } from '@/components/student/StudentPicker';
import { PlusTag } from '@/components/plus/PlusTag';
import { AppText } from '@/components/ui/AppText';
import { Bouncy } from '@/components/ui/Bouncy';
import { Button } from '@/components/ui/Button';
import { PageHeader } from '@/components/ui/PageHeader';
import { Screen } from '@/components/ui/Screen';
import { Segmented } from '@/components/ui/Segmented';
import { haptic, playSound } from '@/lib/feedback';
import { SLOTS, WARDROBE, isFreeLook, type Outfit } from '@/student/wardrobe';
import { useHasPlus } from '@/store/entitlements';
import { useOutfit, useWardrobe } from '@/store/wardrobe';
import { colors, fonts, palette, radius, spacing } from '@/theme/tokens';

type Wearable = 'hat' | 'glasses' | 'color' | 'shoes';
/** Each kind of clothes, and which part of the student its pictures show. */
const CLOTHES: Record<Wearable, { label: string; crop: Crop }> = {
  hat: { label: 'Hats', crop: 'hat' },
  glasses: { label: 'Glasses', crop: 'head' },
  color: { label: 'Colors', crop: 'body' },
  shoes: { label: 'Shoes', crop: 'feet' },
};
type Tab = 'you' | Wearable;
const TABS: { value: Tab; label: string }[] = [
  { value: 'you', label: 'You' },
  ...(Object.keys(CLOTHES) as Wearable[]).map((value) => ({ value, label: CLOTHES[value].label })),
];

/** Change your student and dress them up. Anyone can try everything on; Plus looks are kept with Plus. */
export default function Wardrobe() {
  const { height } = useWindowDimensions();
  const plus = useHasPlus();
  const wearing = useOutfit();
  const wear = useWardrobe((s) => s.wear);
  const [tab, setTab] = useState<Tab>('you');
  const [picks, setPicks] = useState(0);
  const [tried, setTried] = useState<Partial<Outfit>>({});
  const preview: Outfit = { ...wearing, ...tried };
  const onlyTrying = !plus && SLOTS.some((s) => !isFreeLook(s, preview[s]));

  const choose = (slot: Wearable, id: string) => {
    haptic('tap');
    playSound('tap');
    setPicks((n) => n + 1);
    const piece = { [slot]: id } as Partial<Outfit>;
    if (plus || isFreeLook(slot, id)) {
      wear({ ...wearing, ...piece });
      setTried(({ [slot]: _worn, ...rest }) => rest);
    } else {
      setTried((t) => ({ ...t, ...piece }));
    }
  };

  return (
    <Screen
      contentStyle={{ gap: spacing.md }}
      footer={
        onlyTrying ? (
          <View style={{ gap: spacing.xs }}>
            <AppText variant="label" center accessibilityLiveRegion="polite">
              You’re just trying this on. It’s yours to keep with Plus.
            </AppText>
            <Button
              label="See what’s in Plus"
              icon={Sparkles}
              size="md"
              onPress={() => router.push('/plus')}
              fullWidth
            />
          </View>
        ) : undefined
      }>
      <PageHeader title="Your look" />
      <View style={styles.stage}>
        <Student mood="excited" size={height < 700 ? 136 : 184} outfit={preview} cheerKey={picks} />
      </View>
      <Segmented<Tab> label="What to change" value={tab} onChange={setTab} options={TABS} />
      {tab === 'you' ? (
        <StudentPicker
          look={preview}
          onChange={(piece) => {
            wear({ ...wearing, ...piece });
            setPicks((n) => n + 1);
          }}
        />
      ) : (
        <View style={styles.grid} accessibilityRole="radiogroup" accessibilityLabel={CLOTHES[tab].label}>
          {WARDROBE[tab].map((look) => {
            const selected = preview[tab] === look.id;
            const needsPlus = !plus && !look.free;
            return (
              <View key={look.id} style={styles.cell}>
                <Bouncy
                  scaleTo={0.94}
                  accessibilityRole="radio"
                  accessibilityState={{ selected, checked: selected }}
                  accessibilityLabel={`${look.name}${needsPlus ? '. Part of Thinkle Plus. Tap to try it on' : ''}`}
                  onPress={() => choose(tab, look.id)}
                  style={[styles.look, !plus && styles.withTag, selected && styles.selected]}>
                  <StudentPicture size={78} crop={CLOTHES[tab].crop} outfit={{ ...preview, [tab]: look.id }} />
                  <AppText variant="caption" center numberOfLines={2} style={styles.name}>
                    {look.name}
                  </AppText>
                  {selected ? (
                    <View style={styles.tick}>
                      <Check size={13} color="#FFFFFF" strokeWidth={3.5} />
                    </View>
                  ) : null}
                  {needsPlus ? <PlusTag /> : null}
                </Bouncy>
              </View>
            );
          })}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  stage: {
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderRadius: radius.xl,
    backgroundColor: palette.sky.soft,
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -spacing.xxs, rowGap: spacing.xs },
  cell: { width: '33.333%', paddingHorizontal: spacing.xxs },
  look: {
    alignItems: 'center',
    gap: 4,
    minHeight: 128,
    paddingVertical: spacing.xs,
    paddingHorizontal: 4,
    borderRadius: radius.md,
    borderWidth: 2.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  withTag: { minHeight: 146 },
  selected: { borderColor: colors.primary, backgroundColor: palette.lavender.soft },
  name: { fontFamily: fonts.heavy, lineHeight: 16 },
  tick: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
