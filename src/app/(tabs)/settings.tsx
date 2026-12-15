import { router } from 'expo-router';
import {
  Eye,
  Flame,
  Info,
  RotateCcw,
  Shapes,
  ShieldCheck,
  Sparkles,
  Vibrate,
  Volume2,
  type LucideIcon,
} from 'lucide-react-native';
import { useState } from 'react';
import { Platform, StyleSheet, Switch, View } from 'react-native';

import { Mascot } from '@/components/Mascot';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Dialog } from '@/components/ui/Dialog';
import { IconBubble } from '@/components/ui/IconBubble';
import { Screen } from '@/components/ui/Screen';
import { Segmented } from '@/components/ui/Segmented';
import { SectionHeader } from '@/components/ui/SectionHeader';
import type { Difficulty, GameMode } from '@/games/types';
import { haptic } from '@/lib/feedback';
import { useProgress } from '@/store/progress';
import { useSettings, type Settings } from '@/store/settings';
import { useDuel } from '@/store/duel';
import { useStory } from '@/store/story';
import { colors, fonts, palette, spacing, tabBarSpace, type Hue } from '@/theme/tokens';

type ToggleKey = 'soundOn' | 'hapticsOn' | 'reduceMotion' | 'colorHelper' | 'showStreaks';

const TOGGLES: { key: ToggleKey; title: string; body: string; icon: LucideIcon; hue: Hue }[] = [
  { key: 'soundOn', title: 'Sound effects', body: 'Soft chimes for answers and countdowns', icon: Volume2, hue: 'sky' },
  {
    key: 'hapticsOn',
    title: 'Vibration',
    body: 'Gentle taps when you answer (phones only)',
    icon: Vibrate,
    hue: 'grape',
  },
  { key: 'reduceMotion', title: 'Reduce motion', body: 'Calmer screens with fewer animations', icon: Eye, hue: 'mint' },
  {
    key: 'colorHelper',
    title: 'Color helper symbols',
    body: 'Adds a shape to every color in color games',
    icon: Shapes,
    hue: 'coral',
  },
  {
    key: 'showStreaks',
    title: 'Show day streaks',
    body: 'Hide them if you prefer — nothing is lost',
    icon: Flame,
    hue: 'peach',
  },
];

export default function SettingsScreen() {
  const settings = useSettings();
  const resetProgress = useProgress((s) => s.resetProgress);
  const resetStory = useStory((s) => s.resetStory);
  const resetDuels = useDuel((s) => s.resetDuels);
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetDone, setResetDone] = useState(false);

  const set = <K extends keyof Settings>(key: K, value: Settings[K]) => {
    haptic('tap');
    settings.update({ [key]: value } as Partial<Settings>);
  };

  return (
    <Screen bottomInset={tabBarSpace} lively contentStyle={{ gap: spacing.md }}>
      <AppText variant="title">Settings</AppText>

      <SectionHeader title="Sound & accessibility" />
      <Card padded={false}>
        {TOGGLES.map((t, i) => (
          <View key={t.key} style={[styles.toggleRow, i > 0 && styles.divider]}>
            <IconBubble icon={t.icon} hue={t.hue} size={36} />
            <View style={{ flex: 1 }}>
              <AppText variant="label" style={{ fontFamily: fonts.heavy }}>
                {t.title}
              </AppText>
              <AppText variant="caption" color={colors.textMuted} numberOfLines={2} style={{ lineHeight: 16 }}>
                {t.body}
              </AppText>
            </View>
            <Switch
              accessibilityLabel={t.title}
              accessibilityHint={t.body}
              value={settings[t.key]}
              onValueChange={(v) => set(t.key, v)}
              disabled={t.key === 'hapticsOn' && Platform.OS === 'web'}
              trackColor={{ false: colors.border, true: palette[t.hue].base }}
              thumbColor={Platform.OS === 'android' ? (settings[t.key] ? palette[t.hue].deep : '#FFFFFF') : undefined}
              {...(Platform.OS === 'web' ? { activeThumbColor: palette[t.hue].deep } : {})}
            />
          </View>
        ))}
      </Card>

      <SectionHeader title="Game defaults" />
      <Card style={{ gap: spacing.sm, padding: spacing.md }}>
        <View style={{ gap: spacing.xs }}>
          <AppText variant="label">Round length</AppText>
          <Segmented<GameMode>
            label="Default round length"
            value={settings.defaultMode}
            onChange={(v) => set('defaultMode', v)}
            options={[
              { value: 'timed30', label: '30 sec' },
              { value: 'timed60', label: '60 sec' },
              { value: 'rush', label: 'Rush', hint: 'refills' },
              { value: 'practice', label: 'Practice', hint: 'no clock' },
            ]}
          />
        </View>
        <View style={{ gap: spacing.xs }}>
          <AppText variant="label">Difficulty</AppText>
          <Segmented<Difficulty>
            label="Default difficulty"
            value={settings.defaultDifficulty}
            onChange={(v) => set('defaultDifficulty', v)}
            hue="sky"
            options={[
              { value: 'easy', label: 'Easy' },
              { value: 'medium', label: 'Medium' },
              { value: 'hard', label: 'Hard' },
            ]}
          />
        </View>
      </Card>

      <SectionHeader title="Privacy & more" />
      <Card hue="mint" tone="tint" style={styles.privacy}>
        <IconBubble icon={ShieldCheck} hue="mint" filled size={36} />
        <AppText variant="caption" color={colors.textMuted} style={{ flex: 1, lineHeight: 17 }}>
          <AppText variant="caption" style={{ fontFamily: fonts.heavy }}>
            {'Your brain, your data. '}
          </AppText>
          No accounts, chat, ads or loot boxes, and no personal details. Progress stays on this device.
        </AppText>
      </Card>
      <View style={styles.moreRow}>
        <Button
          label="Replay intro"
          variant="secondary"
          icon={Sparkles}
          size="md"
          style={{ flex: 1 }}
          onPress={() => {
            settings.update({ onboarded: false });
            router.replace('/onboarding');
          }}
        />
        <Button
          label="Reset"
          variant="secondary"
          hue="coral"
          icon={RotateCcw}
          size="md"
          style={{ flex: 1 }}
          accessibilityHint="Asks before clearing your progress"
          onPress={() => setConfirmReset(true)}
        />
      </View>
      {resetDone ? (
        <AppText variant="caption" center color={colors.success} accessibilityLiveRegion="polite">
          Progress reset. A fresh start!
        </AppText>
      ) : null}

      <View style={styles.about} accessible accessibilityLabel="Thinkle version 1.0 by Momentra Labs">
        <Info size={16} color={colors.textMuted} />
        <AppText variant="caption" color={colors.textMuted}>
          Thinkle 1.0 · Play. Think. Discover. · by Momentra Labs
        </AppText>
      </View>

      <Dialog
        visible={confirmReset}
        title="Start fresh?"
        message="This clears your XP, levels, badges, records, story progress, duel wins and history on this device. Your settings stay the same. This can't be undone."
        confirmLabel="Yes, reset progress"
        cancelLabel="Keep my progress"
        destructive
        onCancel={() => setConfirmReset(false)}
        onConfirm={() => {
          resetProgress();
          resetStory();
          resetDuels();
          setConfirmReset(false);
          setResetDone(true);
        }}>
        <Mascot mood="curious" size={96} animated={false} />
      </Dialog>
    </Screen>
  );
}

const styles = StyleSheet.create({
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    minHeight: 60,
  },
  privacy: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.md },
  moreRow: { flexDirection: 'row', gap: spacing.sm },
  divider: { borderTopWidth: 1, borderTopColor: colors.border },
  about: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
});
