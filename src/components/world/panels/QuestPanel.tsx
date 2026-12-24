import { Check, RefreshCw } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { Bouncy } from '@/components/ui/Bouncy';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { tapFeedback } from '@/lib/feedback';
import { colors, fonts, palette, radius, spacing } from '@/theme/tokens';
import { getQuest, isDone, type QuestDef } from '@/world/quests';
import { inWords, type Amounts } from '@/world/resources';
import { Hero, Note, RewardChips, SmallButton, type PanelProps } from './parts';

export interface QuestPanelProps extends Omit<PanelProps, 'onTopic'> {
  /** Collects a finished quest and says what it gave. */
  onCollect: (slot: number) => Amounts | null;
  onSwapQuest: (slot: number) => void;
  onGo: (go: QuestDef['go']) => void;
}

/** Mo's three quests. They wait as long as you like. */
export function QuestPanel({ village, onCollect, onSwapQuest, onGo }: QuestPanelProps) {
  /** What was collected while this was open, by place on the board. */
  const [got, setGot] = useState<Record<number, Amounts>>({});
  return (
    <>
      <Hero kicker="Quests" title="From Mo, for fun">
        <Note>They never run out of time. Each finished one makes room for a new one tomorrow.</Note>
      </Hero>
      {village.quests.slots.map((quest, slot) => {
        if (!quest) {
          return (
            <View key={slot} style={[styles.quest, styles.empty]}>
              {got[slot] ? <Check size={20} color={palette.mint.deep} strokeWidth={3.4} /> : null}
              <AppText variant="label" style={{ flex: 1 }} accessibilityLiveRegion="polite">
                {got[slot]
                  ? `Collected ${inWords(got[slot])}! A new quest comes tomorrow.`
                  : 'A new quest comes tomorrow.'}
              </AppText>
            </View>
          );
        }
        const def = getQuest(quest.id)!;
        const done = isDone(quest);
        return (
          <View key={slot} style={[styles.quest, done && styles.done]}>
            <View style={{ flex: 1, gap: 6 }}>
              <AppText variant="label" style={{ fontFamily: fonts.black }}>
                {def.title}
              </AppText>
              <View style={styles.line}>
                <View style={{ flex: 1 }}>
                  <ProgressBar
                    value={quest.have / def.target}
                    hue={done ? 'mint' : 'lavender'}
                    height={10}
                    label={def.title}
                    trackColor={done ? colors.surface : undefined}
                  />
                </View>
                <AppText variant="caption" style={{ fontFamily: fonts.black }}>
                  {`${quest.have} of ${def.target}`}
                </AppText>
              </View>
              <RewardChips reward={def.reward} />
            </View>
            {done ? (
              <SmallButton
                label="Collect"
                says={`Collect ${inWords(def.reward)}`}
                onPress={() => {
                  const reward = onCollect(slot);
                  if (reward) setGot((g) => ({ ...g, [slot]: reward }));
                }}
              />
            ) : (
              <View style={styles.buttons}>
                <SmallButton label="Play" says={`Play for: ${def.title}`} onPress={() => onGo(def.go)} />
                <Bouncy
                  accessibilityRole="button"
                  accessibilityLabel={`Swap this quest: ${def.title}`}
                  hitSlop={8}
                  onPress={() => {
                    tapFeedback();
                    onSwapQuest(slot);
                  }}
                  style={styles.swap}>
                  <RefreshCw size={14} color={colors.textMuted} strokeWidth={2.8} />
                  <AppText variant="caption" color={colors.textMuted} style={{ fontFamily: fonts.heavy }}>
                    Swap
                  </AppText>
                </Bouncy>
              </View>
            )}
          </View>
        );
      })}
    </>
  );
}

const styles = StyleSheet.create({
  quest: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: colors.border,
  },
  done: { borderColor: palette.mint.base, backgroundColor: palette.mint.soft },
  empty: { minHeight: 56, borderStyle: 'dashed' },
  line: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  buttons: { alignItems: 'center', gap: 6 },
  swap: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 2 },
});
