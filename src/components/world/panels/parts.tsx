import { Image } from 'expo-image';
import { Check } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { Chunky } from '@/components/ui/Chunky';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { colors, fonts, palette, radius, spacing } from '@/theme/tokens';
import { listed, type Amounts, type ResourceId, type Wallet } from '@/world/resources';
import type { Village } from '@/world/village';
import type { Art } from '../art';
import { ResourceIcon } from '../ResourceIcon';
import type { SheetTopic } from '../WorldSheet';

/** What every panel gets: the village as it is, and a way to another panel. */
export interface PanelProps {
  village: Village;
  onTopic: (topic: SheetTopic) => void;
}

/** The picture, title and text at the top of a panel. The close button sits over its right corner. */
export function Hero({
  art,
  picture,
  kicker,
  title,
  children,
}: {
  art?: Art;
  picture?: ReactNode;
  kicker?: string;
  title: string;
  children?: ReactNode;
}) {
  const short = useWindowDimensions().height < 700;
  const tall = short ? 96 : 132;
  return (
    <View style={styles.hero}>
      {art ? (
        <Image
          source={art.source}
          contentFit="contain"
          style={{ width: tall * (art.w / art.h), height: tall }}
          alt=""
        />
      ) : (
        picture
      )}
      <View style={styles.words}>
        {kicker ? (
          <AppText
            variant="caption"
            color={palette.lavender.deep}
            style={{ fontFamily: fonts.black, paddingRight: 40 }}>
            {kicker}
          </AppText>
        ) : null}
        <AppText variant="heading" style={{ fontFamily: fonts.black, paddingRight: kicker ? 0 : 40 }}>
          {title}
        </AppText>
        {children}
      </View>
    </View>
  );
}

export function Note({ children }: { children: ReactNode }) {
  return (
    <AppText variant="label" color={colors.textMuted}>
      {children}
    </AppText>
  );
}

/** Every part of a big price on its own row, with a way to the games that earn what is missing. */
export function NeedRows({
  price,
  wallet,
  onTopic,
}: {
  price: Amounts;
  wallet: Wallet;
  onTopic: PanelProps['onTopic'];
}) {
  return (
    <View style={{ gap: spacing.xs }}>
      {listed(price).map((r) => {
        const enough = wallet[r.id] >= r.amount;
        return (
          <NeedRow
            key={r.id}
            icon={<ResourceIcon id={r.id} size={34} />}
            name={r.name}
            have={wallet[r.id]}
            of={r.amount}>
            {enough ? null : <GetButton id={r.id} name={r.name} onTopic={onTopic} />}
          </NeedRow>
        );
      })}
    </View>
  );
}

/** One thing something needs, and how much of it there is. Shows a check once there is enough. */
export function NeedRow({
  icon,
  name,
  have,
  of,
  children,
}: {
  icon: ReactNode;
  name: string;
  have: number;
  of: number;
  /** A way to get more. */
  children?: ReactNode;
}) {
  const shown = Math.min(have, of);
  const enough = have >= of;
  return (
    <View style={styles.need}>
      {icon}
      <View style={{ flex: 1, gap: 3 }}>
        <View style={styles.between}>
          <AppText variant="label" style={{ fontFamily: fonts.heavy }}>
            {name}
          </AppText>
          <AppText variant="label" style={{ fontFamily: fonts.black }}>{`${shown} of ${of}`}</AppText>
        </View>
        <ProgressBar value={shown / of} hue={enough ? 'mint' : 'sunshine'} height={10} label={name} />
      </View>
      {enough ? <Done label={`Enough ${name}`} /> : children}
    </View>
  );
}

export function Done({ label }: { label: string }) {
  return (
    <View style={styles.done} accessible accessibilityLabel={label}>
      <Check size={20} color="#FFFFFF" strokeWidth={3.4} />
    </View>
  );
}

/** Leads to the games that earn a resource. */
export function GetButton({ id, name, onTopic }: { id: ResourceId; name: string; onTopic: PanelProps['onTopic'] }) {
  return (
    <SmallButton
      label="Get"
      says={`Get ${name}`}
      hint="Shows the games that earn it"
      onPress={() => onTopic({ kind: 'resource', id })}
    />
  );
}

/** A small yellow button at the end of a row. */
export function SmallButton({
  label,
  says,
  hint,
  onPress,
}: {
  label: string;
  says: string;
  hint?: string;
  onPress: () => void;
}) {
  return (
    <Chunky
      color={palette.sunshine.base}
      depth={4}
      corner={16}
      accessibilityLabel={says}
      accessibilityHint={hint}
      onPress={onPress}
      faceStyle={styles.small}>
      <AppText variant="label" style={{ fontFamily: fonts.black }}>
        {label}
      </AppText>
    </Chunky>
  );
}

/** A small price on one line. Parts you can't pay yet show what you have: 12/50. */
export function PriceChips({ price, wallet }: { price: Amounts; wallet: Wallet }) {
  return (
    <View style={styles.chips}>
      {listed(price).map((r) => {
        const enough = wallet[r.id] >= r.amount;
        return (
          <View
            key={r.id}
            style={[styles.chip, enough && styles.enough]}
            accessible
            accessibilityLabel={
              enough ? `${r.amount} ${r.name}, you have enough` : `${wallet[r.id]} of ${r.amount} ${r.name}`
            }>
            <ResourceIcon id={r.id} size={20} />
            <AppText variant="caption" style={{ fontFamily: fonts.black }}>
              {enough ? r.amount : `${wallet[r.id]}/${r.amount}`}
            </AppText>
            {enough ? <Check size={14} color={palette.mint.deep} strokeWidth={3.6} /> : null}
          </View>
        );
      })}
    </View>
  );
}

/** What a quest gives, on one line. */
export function RewardChips({ reward }: { reward: Amounts }) {
  return (
    <View style={styles.chips}>
      {listed(reward).map((r) => (
        <View key={r.id} style={styles.chip} accessible accessibilityLabel={`${r.amount} ${r.name}`}>
          <ResourceIcon id={r.id} size={20} />
          <AppText variant="caption" style={{ fontFamily: fonts.black }}>{`+${r.amount}`}</AppText>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 44 },
  words: { flex: 1, gap: 4 },
  between: { flexDirection: 'row', justifyContent: 'space-between' },
  need: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 48 },
  done: {
    width: 36,
    height: 36,
    marginHorizontal: 10,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: palette.mint.deep,
  },
  small: { minHeight: 40, minWidth: 56, paddingHorizontal: 10, alignItems: 'center', justifyContent: 'center' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 5 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingLeft: 4,
    paddingRight: 8,
    paddingVertical: 2,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceMuted,
  },
  enough: { backgroundColor: palette.mint.soft },
});
