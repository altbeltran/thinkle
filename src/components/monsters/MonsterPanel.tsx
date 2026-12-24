import { Check, ChevronsUp, Footprints, Heart, Lock, Map, Play, Sparkles } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';

import { Monster } from '@/components/story/Monster';
import { AppText } from '@/components/ui/AppText';
import { Bouncy } from '@/components/ui/Bouncy';
import { Button } from '@/components/ui/Button';
import { Chunky } from '@/components/ui/Chunky';
import { SparkBurst } from '@/components/ui/SparkBurst';
import { Done, NeedRow } from '@/components/world/panels/parts';
import { ResourceIcon } from '@/components/world/ResourceIcon';
import { getGame } from '@/games/registry';
import type { GameId } from '@/games/types';
import { haptic, playSound, tapFeedback } from '@/lib/feedback';
import { getMonster, type MonsterId } from '@/monsters/catalog';
import { ROUNDS_TO_MEET, levelThatFrees, rarityOf } from '@/monsters/collection';
import { friendOf, nextGrowth, type Friends, type Look } from '@/monsters/friends';
import { useWorld } from '@/store/world';
import { getChapter } from '@/story/chapters';
import { colors, fonts, palette, radius, spacing } from '@/theme/tokens';
import { listed, type Wallet } from '@/world/resources';
import { RARITY_LOOK, SKILL_HUE } from './look';

const LOOKS: readonly Look[] = [1, 2, 3];
const LOOK_NAME: Record<Look, string> = { 1: 'First look', 2: 'Second look', 3: 'Third look' };

interface Shared {
  id: MonsterId;
  /** A game of its skill, for the Play button. */
  game: GameId;
  onPlay: (game: GameId) => void;
}

/** A free creature: say hello, see how it grows, and take it for a walk. */
export function MonsterPanel({
  id,
  game,
  friends,
  wallet,
  walking,
  onPlay,
}: Shared & { friends: Friends; wallet: Wallet; walking: boolean }) {
  const monster = getMonster(id);
  const friend = friendOf(friends, id);
  const next = nextGrowth(id, rarityOf(id), friends, wallet);
  const { height, width } = useWindowDimensions();
  const [said, setSaid] = useState(-1);
  const [hops, setHops] = useState(0);
  const [grown, setGrown] = useState(0);
  const hue = palette[SKILL_HUE[monster.skill]];
  const big = height < 640 ? 100 : 128;

  const hello = () => {
    playSound(monster.voice);
    haptic('tap');
    setHops((n) => n + 1);
  };
  const talk = () => {
    hello();
    setSaid((n) => (n + 1) % monster.lines.length);
  };
  const grow = () => {
    if (!useWorld.getState().grow(id)) return;
    playSound('levelUp');
    haptic('celebrate');
    setHops((n) => n + 1);
    setGrown((n) => n + 1);
  };
  const walk = () => {
    useWorld.getState().walkWith(walking ? null : id);
    if (walking) tapFeedback();
    else hello();
  };

  return (
    <>
      <View style={styles.hero}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${monster.name}. Say hello`}
          onPress={talk}
          style={[styles.stage, { backgroundColor: hue.soft }]}>
          <Monster monster={monster} mood="freed" look={friend.wears} size={big} hopKey={hops} />
          <View pointerEvents="none" style={styles.sparks}>
            <SparkBurst trigger={grown} size={big * 1.5} />
          </View>
        </Pressable>
        <View style={{ flex: 1, gap: 3 }}>
          <Kind id={id} />
          <AppText variant={width < 350 ? 'subheading' : 'heading'} style={{ fontFamily: fonts.black }}>
            {monster.name}
          </AppText>
          {said < 0 ? (
            <AppText variant="label" color={colors.textMuted} style={styles.words}>
              {monster.about}
            </AppText>
          ) : (
            <View style={[styles.words, styles.bubble, { borderColor: hue.base }]} accessibilityLiveRegion="polite">
              <AppText variant="label">{monster.lines[said]}</AppText>
            </View>
          )}
        </View>
      </View>

      <View style={styles.looks} accessibilityRole="radiogroup" accessibilityLabel="Looks">
        {LOOKS.map((look) => {
          const has = look <= friend.look;
          const on = look === friend.wears;
          return (
            <Bouncy
              key={look}
              scaleTo={has ? 0.94 : 1}
              disabled={!has}
              accessibilityRole="radio"
              accessibilityState={{ checked: on, selected: on, disabled: !has }}
              accessibilityLabel={`${LOOK_NAME[look]}${has ? '' : ', not yet'}`}
              onPress={() => {
                if (on) return;
                tapFeedback();
                useWorld.getState().wear(id, look);
                setHops((n) => n + 1);
              }}
              style={[styles.look, on ? { borderColor: colors.primary, backgroundColor: colors.surface } : null]}>
              <View pointerEvents="none" style={has ? null : { opacity: 0.5 }}>
                <Monster
                  monster={monster}
                  mood="freed"
                  look={look}
                  size={height < 640 ? 60 : 76}
                  animated={false}
                  ambience={false}
                />
              </View>
              {on || !has ? (
                <View style={[styles.mark, { backgroundColor: on ? colors.primary : colors.textMuted }]}>
                  {on ? (
                    <Check size={13} color="#FFFFFF" strokeWidth={4} />
                  ) : (
                    <Lock size={12} color="#FFFFFF" strokeWidth={3} />
                  )}
                </View>
              ) : null}
            </Bouncy>
          );
        })}
      </View>

      {next ? (
        <View style={{ gap: spacing.xs }}>
          <NeedRow icon={<HeartIcon />} name="Friendship" have={next.hearts} of={next.needs} />
          {listed(next.price).map((r) => (
            <NeedRow
              key={r.id}
              icon={<ResourceIcon id={r.id} size={34} />}
              name={r.name}
              have={wallet[r.id]}
              of={r.amount}
            />
          ))}
        </View>
      ) : (
        <View style={styles.best}>
          <HeartIcon />
          <AppText variant="label" style={{ flex: 1, fontFamily: fonts.black }}>
            Best friends! All three looks are yours.
          </AppText>
          <Done label="Fully grown" />
        </View>
      )}

      <View style={styles.actions}>
        {next?.ready ? (
          <Button label="Grow!" icon={ChevronsUp} hue="mint" onPress={grow} style={{ flex: 1 }} />
        ) : (
          <Button
            label={`Play ${getGame(game)!.name}`}
            icon={Play}
            variant="sunny"
            size="md"
            accessibilityHint={`Makes you and ${monster.name} better friends`}
            onPress={() => onPlay(game)}
            style={{ flex: 1 }}
          />
        )}
        <Chunky
          color={walking ? palette.mint.deep : colors.surface}
          edge={walking ? undefined : colors.border}
          outline={walking ? undefined : colors.border}
          accessibilityRole="switch"
          accessibilityLabel={`Walk with you in the village`}
          accessibilityState={{ checked: walking }}
          sound={false}
          onPress={walk}
          faceStyle={styles.walk}>
          <Footprints size={22} color={walking ? '#FFFFFF' : colors.text} strokeWidth={2.6} />
          <AppText variant="caption" color={walking ? '#FFFFFF' : colors.text} style={styles.walkWord}>
            {walking ? 'Walking' : 'Walk'}
          </AppText>
        </Chunky>
      </View>
    </>
  );
}

export interface UnknownPanelProps extends Shared {
  /** Rounds of its skill played so far. */
  rounds: number;
  plus: boolean;
  onStory: () => void;
  onPlus: () => void;
}

/** A creature you haven't met: only its shape, and what to do to meet it. */
export function UnknownPanel({ id, game, rounds, plus, onPlay, onStory, onPlus }: UnknownPanelProps) {
  const monster = getMonster(id);
  const level = levelThatFrees(id);
  const land = level ? getChapter(level.chapterId)!.land : null;
  return (
    <>
      <View style={styles.hero}>
        <View style={[styles.stage, { backgroundColor: colors.surfaceMuted }]}>
          <Monster monster={monster} mood="freed" unknown size={112} ambience={false} animated={false} />
        </View>
        <View style={{ flex: 1, gap: 4 }}>
          <Kind id={id} />
          <AppText variant="heading" style={{ fontFamily: fonts.black }}>
            Who is this?
          </AppText>
          <AppText variant="label" color={colors.textMuted}>
            {level
              ? plus
                ? `Lost in the fog in ${land}, one of the Thinkle Plus lands.`
                : `Lost in the fog in ${land}. Beat level ${level.number} to set them free.`
              : `Comes to your village once you have played ${ROUNDS_TO_MEET} rounds of ${monster.skill} games.`}
          </AppText>
        </View>
      </View>
      {level ? null : <NeedRow icon={<HeartIcon />} name="Rounds played" have={rounds} of={ROUNDS_TO_MEET} />}
      {plus ? (
        <Button label="See what’s in Plus" icon={Sparkles} variant="secondary" onPress={onPlus} fullWidth />
      ) : level ? (
        <Button label="To the story" icon={Map} hue="mint" onPress={onStory} fullWidth />
      ) : (
        <Button
          label={`Play ${getGame(game)!.name}`}
          icon={Play}
          variant="sunny"
          onPress={() => onPlay(game)}
          fullWidth
        />
      )}
    </>
  );
}

/** Its skill and rarity, on one line. */
function Kind({ id }: { id: MonsterId }) {
  const { skill } = getMonster(id);
  const { name, icon: Icon } = RARITY_LOOK[rarityOf(id)];
  const color = palette[SKILL_HUE[skill]].deep;
  return (
    <View style={styles.kind} accessible accessibilityLabel={`${skill}, ${name}`}>
      <AppText variant="caption" color={color} style={{ fontFamily: fonts.black }}>
        {skill}
      </AppText>
      <Icon size={13} color={color} strokeWidth={2.8} />
      <AppText variant="caption" color={color} style={{ fontFamily: fonts.black }}>
        {name}
      </AppText>
    </View>
  );
}

function HeartIcon() {
  return (
    <View style={styles.heart}>
      <Heart size={20} color={palette.coral.deep} fill={palette.coral.base} strokeWidth={2.4} />
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  stage: { borderRadius: radius.lg, padding: 4, alignItems: 'center', justifyContent: 'center' },
  sparks: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  // Room for three lines, so nothing jumps when it talks.
  words: { minHeight: 57 },
  bubble: {
    borderWidth: 2,
    borderRadius: radius.md,
    paddingHorizontal: 10,
    paddingVertical: 6,
    justifyContent: 'center',
  },
  kind: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingRight: 40 },
  looks: { flexDirection: 'row', gap: spacing.xs },
  look: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 4,
    borderRadius: radius.md,
    borderWidth: 3,
    borderColor: 'transparent',
    backgroundColor: colors.surfaceMuted,
  },
  mark: {
    position: 'absolute',
    top: 5,
    right: 5,
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  best: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 48 },
  heart: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: palette.coral.soft,
  },
  actions: { flexDirection: 'row', alignItems: 'stretch', gap: spacing.xs },
  walk: { width: 74, minHeight: 50, alignItems: 'center', justifyContent: 'center' },
  walkWord: { fontFamily: fonts.black, lineHeight: 16 },
});
