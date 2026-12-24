import { ArrowRight } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { Bouncy } from '@/components/ui/Bouncy';
import { Button } from '@/components/ui/Button';
import { Segmented } from '@/components/ui/Segmented';
import { tapFeedback } from '@/lib/feedback';
import { colors, fonts, palette, radius, spacing } from '@/theme/tokens';
import { MARKET_AMOUNTS, MARKET_RATE } from '@/world/market';
import { RESOURCES, RESOURCE_IDS, type ResourceId, type Wallet } from '@/world/resources';
import { ResourceIcon } from '../ResourceIcon';
import { Hero, Note, type PanelProps } from './parts';

const nameOf = (id: ResourceId) => RESOURCES.find((r) => r.id === id)!.name;

/** Swaps what you have too much of for what you need, always two for one. */
export function MarketPanel({
  village,
  onSwap,
}: Omit<PanelProps, 'onTopic'> & { onSwap: (from: ResourceId, to: ResourceId, get: number) => boolean }) {
  const { wallet } = village;
  // Starts with the most useful swap: from what you have most of to what you have least of.
  const [from, setFrom] = useState<ResourceId>(() => by(wallet)[RESOURCE_IDS.length - 1]);
  const [to, setTo] = useState<ResourceId>(() => by(wallet)[0]);
  const [amount, setAmount] = useState<string>(String(MARKET_AMOUNTS[0]));
  const [done, setDone] = useState<string | null>(null);
  const get = Number(amount);
  const give = get * MARKET_RATE;
  const enough = wallet[from] >= give;
  const choose = (what: 'from' | 'to', id: ResourceId) => {
    tapFeedback();
    setDone(null);
    // Choosing the same one on both sides turns the swap around.
    if (what === 'from') {
      if (id === to) setTo(from);
      setFrom(id);
    } else {
      if (id === from) setFrom(to);
      setTo(id);
    }
  };

  return (
    <>
      <Hero kicker="Market" title="Two for one, always">
        <Note>{done ?? 'Swap what you have plenty of. The price never changes.'}</Note>
      </Hero>
      <Row label="You give" wallet={wallet} chosen={from} onChoose={(id) => choose('from', id)} />
      <Row label="You get" wallet={wallet} chosen={to} onChoose={(id) => choose('to', id)} />
      <Segmented
        label="How much to get"
        value={amount}
        onChange={(v) => {
          setDone(null);
          setAmount(v);
        }}
        options={MARKET_AMOUNTS.map((n) => ({ value: String(n), label: `Get ${n}`, hint: `for ${n * MARKET_RATE}` }))}
      />
      <View style={styles.bottom}>
        <View style={styles.deal} accessible accessibilityLabel={`${give} ${nameOf(from)} for ${get} ${nameOf(to)}`}>
          <ResourceIcon id={from} size={28} />
          <AppText variant="subheading" style={{ fontFamily: fonts.black }}>
            {give}
          </AppText>
          <ArrowRight size={20} color={colors.text} strokeWidth={3} />
          <ResourceIcon id={to} size={28} />
          <AppText variant="subheading" style={{ fontFamily: fonts.black }}>
            {get}
          </AppText>
        </View>
        <Button
          label={enough ? 'Swap' : 'Not enough'}
          size="md"
          hue="mint"
          disabled={!enough}
          onPress={() => {
            if (onSwap(from, to, get)) setDone(`Done! ${get} ${nameOf(to)} for you.`);
          }}
        />
      </View>
    </>
  );
}

/** The resources, from the least to the most held. */
const by = (wallet: Wallet) => [...RESOURCE_IDS].sort((a, b) => wallet[a] - wallet[b]);

function Row({
  label,
  wallet,
  chosen,
  onChoose,
}: {
  label: string;
  wallet: Wallet;
  chosen: ResourceId;
  onChoose: (id: ResourceId) => void;
}) {
  return (
    <View style={{ gap: spacing.xxs }}>
      <AppText variant="label" style={{ fontFamily: fonts.black }}>
        {label}
      </AppText>
      <View style={styles.row} accessibilityRole="radiogroup" accessibilityLabel={label}>
        {RESOURCES.map((r) => {
          const on = r.id === chosen;
          return (
            <Bouncy
              key={r.id}
              scaleTo={0.93}
              accessibilityRole="radio"
              accessibilityState={{ checked: on, selected: on }}
              accessibilityLabel={`${r.name}, you have ${wallet[r.id]}`}
              onPress={() => onChoose(r.id)}
              style={[styles.tile, on && styles.chosen]}>
              <ResourceIcon id={r.id} size={30} />
              <AppText variant="caption" numberOfLines={1} style={{ fontFamily: on ? fonts.black : fonts.bold }}>
                {wallet[r.id].toLocaleString('en-US')}
              </AppText>
            </Bouncy>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.xs },
  tile: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 5,
    borderRadius: radius.sm,
    borderWidth: 3,
    borderColor: 'transparent',
    backgroundColor: colors.surfaceMuted,
  },
  chosen: { borderColor: colors.primary, backgroundColor: palette.lavender.soft },
  bottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  deal: { flexDirection: 'row', alignItems: 'center', gap: 6 },
});
