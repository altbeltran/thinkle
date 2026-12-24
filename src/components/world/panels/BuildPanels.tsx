import { Hammer, Play } from 'lucide-react-native';
import { View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { spacing } from '@/theme/tokens';
import { getBuilding, withThe } from '@/world/buildings';
import { nextCastle } from '@/world/castle';
import { effectOf, nextUpgrade, type UpgradeId } from '@/world/upgrades';
import { buildingArt } from '../art';
import { Hero, NeedRows, Note, type PanelProps } from './parts';

/** The castle: what the next level brings, and what it still needs. */
export function CastlePanel({ village, onTopic, onBuild }: PanelProps & { onBuild: () => void }) {
  const { castle, wallet, levels } = village;
  const next = nextCastle(castle, wallet);
  const opens = next?.opens.map((b) => withThe(b.name)).join(' and ');
  return (
    <>
      <Hero
        art={buildingArt('castle', next?.level ?? castle, levels)}
        kicker={next ? `Now at level ${castle}` : 'Thinkle Castle'}
        title={next ? `Castle level ${next.level}` : `Level ${castle}`}>
        <Note>
          {opens
            ? `Lifts the Brain Fog and opens ${opens}.`
            : 'The grandest castle of all. You built the whole thing by playing!'}
        </Note>
      </Hero>
      {next ? (
        <>
          <NeedRows price={next.price} wallet={wallet} onTopic={onTopic} />
          <Button
            label={next.ready ? 'Build!' : 'Play to earn the rest'}
            icon={next.ready ? Hammer : undefined}
            hue="mint"
            disabled={!next.ready}
            onPress={onBuild}
            fullWidth
          />
        </>
      ) : null}
    </>
  );
}

/** A building with levels of its own. The Academy is also the way to the games. */
export function UpgradePanel({
  id,
  village,
  onTopic,
  onUpgrade,
  onGames,
}: PanelProps & { id: UpgradeId; onUpgrade: (id: UpgradeId) => void; onGames: () => void }) {
  const { castle, wallet, levels } = village;
  const { name } = getBuilding(id);
  const level = levels[id];
  const next = nextUpgrade(id, levels, castle, wallet);
  const games =
    id === 'academy' ? (
      <Button
        label="Play"
        accessibilityHint="Shows all the games"
        icon={Play}
        variant="sunny"
        onPress={onGames}
        style={{ flex: 1 }}
        fullWidth
      />
    ) : null;
  return (
    <>
      <Hero
        art={buildingArt(id, castle, next ? { ...levels, [id]: next.level } : levels)}
        kicker={`Level ${level}`}
        title={name}>
        <Note>{`${effectOf(id, level)}.`}</Note>
        {next ? <Note>{`Level ${next.level}: ${lower(effectOf(id, next.level))}.`}</Note> : null}
      </Hero>
      {next && next.needsCastle === null ? (
        <>
          <NeedRows price={next.price} wallet={wallet} onTopic={onTopic} />
          <View style={{ flexDirection: 'row', gap: spacing.xs }}>
            {games}
            <Button
              label="Build!"
              icon={Hammer}
              hue="mint"
              disabled={!next.ready}
              onPress={() => onUpgrade(id)}
              style={{ flex: 1 }}
            />
          </View>
        </>
      ) : (
        <>
          <Note>
            {next
              ? `A castle of level ${next.needsCastle} comes first. Then this can grow too.`
              : 'This is as grand as it gets. Beautiful work!'}
          </Note>
          <View style={{ flexDirection: 'row', gap: spacing.xs }}>
            {games}
            {next ? (
              <Button
                label="Castle"
                variant="secondary"
                icon={Hammer}
                onPress={() => onTopic({ kind: 'castle' })}
                style={{ flex: 1 }}
              />
            ) : null}
          </View>
        </>
      )}
    </>
  );
}

const lower = (s: string) => `${s[0].toLowerCase()}${s.slice(1)}`;
