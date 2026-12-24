import { ChevronsUp, Heart, ScrollText, type LucideIcon } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { getMonster, type MonsterId } from '@/monsters/catalog';
import type { SessionOutcome } from '@/progression/profile';
import { inWords, listed, type Amounts } from '@/world/resources';
import { colors, fonts, palette, radius } from '@/theme/tokens';
import { ResourceIcon } from './ResourceIcon';

/** The names in a sentence: "Smudge", "Smudge and Nod", or "4 friends". */
const who = (ids: readonly MonsterId[]) =>
  ids.length > 2 ? `${ids.length} friends` : ids.map((id) => getMonster(id).name).join(' and ');

/**
 * What a finished round added to the village, any quest it finished, and news about creatures.
 * Shows nothing when there is nothing to tell.
 */
export function Earned({ outcome }: { outcome: SessionOutcome }) {
  const { earned = {}, questsFinished: quests = 0, joined = [], closer = [] } = outcome;
  const got = listed(earned);
  if (got.length === 0 && quests === 0 && joined.length === 0 && closer.length === 0) return null;
  return (
    <View style={styles.all}>
      {got.length > 0 ? <Got got={got} amounts={earned} /> : null}
      {quests > 0 ? (
        <News icon={ScrollText}>
          {`${quests === 1 ? 'Quest' : `${quests} quests`} finished! Collect ${quests === 1 ? 'it' : 'them'} in your village.`}
        </News>
      ) : null}
      {joined.length > 0 ? <News icon={Heart}>{`${who(joined)} came to live in your village!`}</News> : null}
      {closer.length > 0 ? (
        <News icon={ChevronsUp}>{`${who(closer)} ${closer.length > 1 ? 'want' : 'wants'} to grow! See Monsters.`}</News>
      ) : null}
    </View>
  );
}

function News({ icon: Icon, children }: { icon: LucideIcon; children: string }) {
  return (
    <View style={styles.news}>
      <Icon size={18} color={colors.text} strokeWidth={2.6} style={{ flexShrink: 0 }} />
      <AppText variant="label" style={{ fontFamily: fonts.black, flexShrink: 1 }}>
        {children}
      </AppText>
    </View>
  );
}

function Got({ got, amounts }: { got: ReturnType<typeof listed>; amounts: Amounts }) {
  return (
    <View style={styles.row} accessible accessibilityLabel={`For your village: ${inWords(amounts)}`}>
      <AppText variant="label" style={{ fontFamily: fonts.heavy }}>
        For your village
      </AppText>
      <View style={styles.list}>
        {got.map((r) => (
          <View key={r.id} style={styles.chip}>
            <ResourceIcon id={r.id} size={22} />
            <AppText variant="label" style={{ fontFamily: fonts.black }}>{`+${r.amount}`}</AppText>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  all: { gap: 8 },
  news: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.md,
    backgroundColor: palette.sunshine.base,
  },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' },
  list: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingLeft: 5,
    paddingRight: 10,
    paddingVertical: 3,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
  },
});
