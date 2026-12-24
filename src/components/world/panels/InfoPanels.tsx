import { Image } from 'expo-image';
import { Hammer, Play } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { GameArt } from '@/components/game/GameArt';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Chunky } from '@/components/ui/Chunky';
import { getGame } from '@/games/registry';
import type { GameId } from '@/games/types';
import { colors, fonts, palette, radius, spacing } from '@/theme/tokens';
import { getBuilding, withThe, type BuildingId } from '@/world/buildings';
import { RESOURCES, type ResourceId } from '@/world/resources';
import { gamesFor } from '@/world/rewards';
import { LAND } from '../art';
import { ResourceIcon } from '../ResourceIcon';
import { Hero, Note, type PanelProps } from './parts';

/** What earns each resource, in words. */
const FROM: Record<ResourceId, string> = {
  gold: 'math games',
  wood: 'memory games',
  stone: 'focus and logic games',
  crystal: 'color games',
};

/** A resource, and the games that earn it. */
export function ResourcePanel({
  id,
  village,
  onPlay,
}: Omit<PanelProps, 'onTopic'> & { id: ResourceId; onPlay: (game: GameId) => void }) {
  const { name } = RESOURCES.find((r) => r.id === id)!;
  return (
    <>
      <Hero picture={<ResourceIcon id={id} size={72} />} title={name}>
        <Note>
          {`You have ${village.wallet[id].toLocaleString('en-US')}. Earned in ${FROM[id]}. Every right answer counts, and harder levels earn more.`}
        </Note>
      </Hero>
      <View style={{ gap: spacing.sm }}>
        {gamesFor(id).map((g) => {
          const game = getGame(g)!;
          return (
            <Chunky
              key={g}
              color={palette[game.hue].base}
              accessibilityLabel={`Play ${game.name}. ${game.tagline}.`}
              onPress={() => onPlay(g)}
              faceStyle={styles.game}>
              <GameArt id={g} size={44} />
              <View style={{ flex: 1 }}>
                <AppText variant="subheading" style={{ fontFamily: fonts.black }}>
                  {game.name}
                </AppText>
                <AppText variant="caption" numberOfLines={1} style={{ fontFamily: fonts.bold }}>
                  {game.tagline}
                </AppText>
              </View>
              <View style={styles.play}>
                <Play size={18} color="#FFFFFF" fill="#FFFFFF" />
              </View>
            </Chunky>
          );
        })}
      </View>
    </>
  );
}

const cap = (s: string) => `${s[0].toUpperCase()}${s.slice(1)}`;

/** An island that is still under the Brain Fog. */
export function FogPanel({ id, onCastle }: { id: BuildingId; onCastle: () => void }) {
  const { name, opensAt, purpose } = getBuilding(id);
  return (
    <>
      <Hero
        picture={<Image source={LAND.fog.source} contentFit="contain" style={{ width: 104, height: 90 }} alt="" />}
        title="The Brain Fog is here">
        <Note>
          {`Raise your castle to level ${opensAt} to lift it. ${cap(withThe(name))} is waiting underneath: ${purpose[0].toLowerCase()}${purpose.slice(1)}.`}
        </Note>
      </Hero>
      <Button label="See the castle" icon={Hammer} onPress={onCastle} fullWidth />
    </>
  );
}

const styles = StyleSheet.create({
  game: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.xs },
  play: {
    width: 36,
    height: 36,
    marginRight: spacing.xxs,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.text,
  },
});
