import { Check, Crown, KeyRound } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { tapFeedback } from '@/lib/feedback';
import type { Chapter } from '@/story/chapters';
import { CASTLE, KEY_LANDS, hasKey, storyGoal } from '@/story/goal';
import { isStoryComplete, type StarMap } from '@/story/rules';
import { colors, palette } from '@/theme/tokens';

const SIZE = 38;

/**
 * The whole story at a glance: four castle keys, then the Brain Fog. Keys already won
 * are filled in and ticked; the one to win next has a gold ring. Tap one to travel there.
 */
export function KeyTrail({ stars, onPick }: { stars: StarMap; onPick?: (land: Chapter) => void }) {
  const goal = storyGoal(stars);
  const stops = [...KEY_LANDS, CASTLE];
  return (
    <View style={styles.row}>
      {stops.map((land, i) => {
        const castle = land === CASTLE;
        const done = castle ? isStoryComplete(stars) : hasKey(land, stars);
        const now = goal?.land === land;
        const hue = palette[land.hue];
        const Icon = castle ? Crown : KeyRound;
        const name = castle ? 'The Brain Fog, the final boss' : land.key;
        return (
          <View key={land.id} style={[styles.row, i > 0 && { flex: 1 }]}>
            {i > 0 ? <View style={styles.dash} /> : null}
            <Pressable
              accessibilityRole={onPick ? 'button' : 'image'}
              accessibilityLabel={`${name}, ${done ? (castle ? 'cleared' : 'won') : now ? 'your goal now' : 'still to come'}`}
              accessibilityHint={onPick ? `Shows ${land.land} on the map` : undefined}
              disabled={!onPick}
              hitSlop={6}
              onPress={() => {
                tapFeedback();
                onPick?.(land);
              }}
              style={[
                styles.stop,
                done && { backgroundColor: hue.base, borderColor: '#FFFFFF', borderStyle: 'solid' },
                now && { borderColor: palette.sunshine.base, borderStyle: 'solid', backgroundColor: '#FFFFFF' },
              ]}>
              <Icon size={20} color={done ? colors.text : now ? hue.deep : '#FFFFFF'} strokeWidth={2.6} />
              {done ? (
                <View style={styles.tick}>
                  <Check size={10} color="#FFFFFF" strokeWidth={4.5} />
                </View>
              ) : null}
            </Pressable>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  dash: {
    flex: 1,
    height: 0,
    marginHorizontal: 4,
    borderTopWidth: 3,
    borderStyle: 'dashed',
    borderColor: 'rgba(255,255,255,0.5)',
  },
  stop: {
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
    borderWidth: 3,
    borderStyle: 'dashed',
    borderColor: 'rgba(255,255,255,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tick: {
    position: 'absolute',
    right: -5,
    bottom: -4,
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    backgroundColor: colors.success,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
