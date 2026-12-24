import { ArrowRight, Lock } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { ABILITY_LOOK } from '@/components/abilityLook';
import { AppText } from '@/components/ui/AppText';
import { abilitiesForLevel } from '@/progression/abilities';
import { colors, fonts, palette, radius, spacing } from '@/theme/tokens';
import { PROJECTS, RESEARCH_STEPS, nextResearch, withResearch, type ResearchId } from '@/world/lab';
import { RESOURCES, mostMissing } from '@/world/resources';
import { Done, GetButton, Hero, Note, PriceChips, SmallButton, type PanelProps } from './parts';

export interface LabPanelProps extends PanelProps {
  playerLevel: number;
  onStudy: (id: ResearchId) => void;
}

/** Three things to study. Each makes an ability last longer in Rush. */
export function LabPanel({ village, playerLevel, onTopic, onStudy }: LabPanelProps) {
  const { research, wallet } = village;
  return (
    <>
      <Hero kicker="Research Lab" title="Stronger abilities">
        <Note>For your own Rush rounds. Duels and matches stay the same for everyone.</Note>
      </Hero>
      {PROJECTS.map((p) => {
        const { icon: Icon, hue } = ABILITY_LOOK[p.id];
        const locked = playerLevel < p.playerLevel;
        const next = nextResearch(p.id, research, wallet);
        const kit = withResearch(abilitiesForLevel(Math.max(playerLevel, p.playerLevel)), research);
        const now = kit[`${p.id}Ms`] / 1000;
        const missing = next && mostMissing(next.missing);
        return (
          <View key={p.id} style={styles.project}>
            <View style={[styles.icon, { backgroundColor: palette[hue].soft }]}>
              <Icon size={24} color={palette[hue].deep} strokeWidth={2.6} />
            </View>
            <View style={{ flex: 1, gap: 4 }}>
              <View style={styles.line}>
                <AppText variant="label" style={{ fontFamily: fonts.black, flexShrink: 1 }}>
                  {p.name}
                </AppText>
                <View
                  style={styles.pips}
                  accessible
                  accessibilityLabel={`${research[p.id]} of ${RESEARCH_STEPS} steps finished`}>
                  {Array.from({ length: RESEARCH_STEPS }, (_, i) => (
                    <View key={i} style={[styles.pip, i < research[p.id] && styles.filled]} />
                  ))}
                </View>
              </View>
              <View style={styles.line}>
                <AppText variant="caption" style={{ flexShrink: 1 }}>{`${p.what} ${now}s`}</AppText>
                {next && !locked ? (
                  <>
                    <ArrowRight size={14} color={colors.text} strokeWidth={3} />
                    <AppText variant="caption" style={{ fontFamily: fonts.black }}>{`${now + next.seconds}s`}</AppText>
                  </>
                ) : null}
              </View>
              {next && !locked ? <PriceChips price={next.price} wallet={wallet} /> : null}
            </View>
            {locked ? (
              <View style={styles.locked}>
                <Lock size={14} color={colors.text} strokeWidth={2.8} />
                <AppText variant="caption" style={{ fontFamily: fonts.heavy }}>{`Level ${p.playerLevel}`}</AppText>
              </View>
            ) : !next ? (
              <Done label="Finished" />
            ) : missing ? (
              <GetButton id={missing} name={RESOURCES.find((r) => r.id === missing)!.name} onTopic={onTopic} />
            ) : (
              <SmallButton label="Study" says={`Study ${p.name}`} onPress={() => onStudy(p.id)} />
            )}
          </View>
        );
      })}
    </>
  );
}

const styles = StyleSheet.create({
  project: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    padding: spacing.xs,
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: colors.border,
  },
  icon: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  line: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  pips: { flexDirection: 'row', gap: 3 },
  pip: { width: 10, height: 10, borderRadius: 5, borderWidth: 2, borderColor: palette.lavender.deep },
  filled: { backgroundColor: palette.lavender.deep },
  locked: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingRight: 4 },
});
