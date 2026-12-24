import { Image } from 'expo-image';
import { Check, Hammer, MapPin, PackageOpen } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { Bouncy } from '@/components/ui/Bouncy';
import { Button } from '@/components/ui/Button';
import { tapFeedback } from '@/lib/feedback';
import { colors, palette, radius, spacing } from '@/theme/tokens';
import { RESOURCES, mostMissing, offer } from '@/world/resources';
import { DECORATIONS, getDecoration, spotWith, type DecorationId } from '@/world/workshop';
import { DECORATION_ART } from '../art';
import { Hero, Note, PriceChips, type PanelProps } from './parts';

export interface WorkshopPanelProps extends PanelProps {
  /** The decoration to show first. */
  first?: DecorationId;
  /** Makes it, and then lets the player choose where it goes. */
  onMake: (id: DecorationId) => void;
  onPlace: (id: DecorationId) => void;
  onPutAway: (id: DecorationId) => void;
}

/** All the decorations: choose one to see its price, make it, or give it a place. */
export function WorkshopPanel({ village, first, onTopic, onMake, onPlace, onPutAway }: WorkshopPanelProps) {
  const { made, placed, wallet } = village;
  const short = useWindowDimensions().height < 640;
  // Starts with something new to make, or the first one when everything is made.
  const [id, setId] = useState<DecorationId>(
    () => first ?? (DECORATIONS.find((d) => !made.includes(d.id)) ?? DECORATIONS[0]).id,
  );
  const { name, price } = getDecoration(id);
  const have = made.includes(id);
  const out = spotWith(id, placed) !== null;
  const cost = offer(wallet, price);
  const missing = mostMissing(cost.missing);

  return (
    <>
      <Hero art={DECORATION_ART[id]} kicker="Workshop" title={name}>
        {have ? (
          <Note>{out ? 'It stands in your village.' : 'Made, and waiting for a place.'}</Note>
        ) : (
          <PriceChips price={price} wallet={wallet} />
        )}
      </Hero>
      <View style={styles.grid} accessibilityRole="radiogroup" accessibilityLabel="Decorations">
        {DECORATIONS.map((d) => {
          const on = d.id === id;
          const isMade = made.includes(d.id);
          return (
            <Bouncy
              key={d.id}
              scaleTo={0.92}
              accessibilityRole="radio"
              accessibilityState={{ checked: on, selected: on }}
              accessibilityLabel={`${d.name}${isMade ? ', made' : ''}`}
              onPress={() => {
                tapFeedback();
                setId(d.id);
              }}
              style={[styles.tile, { height: short ? 58 : 72 }, on && styles.chosen]}>
              <Image source={DECORATION_ART[d.id].source} contentFit="contain" style={styles.picture} alt="" />
              {isMade ? (
                <View style={styles.made}>
                  <Check size={12} color="#FFFFFF" strokeWidth={4} />
                </View>
              ) : null}
            </Bouncy>
          );
        })}
      </View>
      {have ? (
        <View style={styles.actions}>
          <Button
            size="md"
            label={out ? 'Move' : 'Place it'}
            icon={MapPin}
            onPress={() => onPlace(id)}
            style={{ flex: 1 }}
          />
          {out ? (
            <Button
              label="Put away"
              size="md"
              variant="secondary"
              icon={PackageOpen}
              onPress={() => onPutAway(id)}
              style={{ flex: 1.2 }}
            />
          ) : null}
        </View>
      ) : missing ? (
        <Button
          label={`Get ${RESOURCES.find((r) => r.id === missing)!.name}`}
          variant="sunny"
          accessibilityHint="Shows the games that earn it"
          onPress={() => onTopic({ kind: 'resource', id: missing })}
          fullWidth
        />
      ) : (
        <Button label="Make it!" icon={Hammer} hue="mint" onPress={() => onMake(id)} fullWidth />
      )}
      {short ? null : (
        <AppText variant="caption" center color={colors.textMuted}>
          Yours forever. Move them any time you like.
        </AppText>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  tile: {
    // Four in a row, whatever the width.
    flexBasis: '22%',
    flexGrow: 1,
    padding: 4,
    borderRadius: radius.sm,
    borderWidth: 3,
    borderColor: 'transparent',
    backgroundColor: palette.mint.soft,
  },
  chosen: { borderColor: colors.primary, backgroundColor: colors.surface },
  picture: { flex: 1 },
  made: {
    position: 'absolute',
    top: 3,
    right: 3,
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: palette.mint.deep,
  },
  actions: { flexDirection: 'row', gap: spacing.xs },
});
