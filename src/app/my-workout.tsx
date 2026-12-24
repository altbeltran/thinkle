import { ArrowUp, Check, Pencil, Play, Plus, Trash2, X } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { GameArt } from '@/components/game/GameArt';
import { Mo } from '@/components/Mo';
import { PlusGate } from '@/components/plus/PlusGate';
import { AppText } from '@/components/ui/AppText';
import { Bouncy } from '@/components/ui/Bouncy';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Dialog } from '@/components/ui/Dialog';
import { PageHeader } from '@/components/ui/PageHeader';
import { Screen } from '@/components/ui/Screen';
import { GAMES, getGame } from '@/games/registry';
import { haptic } from '@/lib/feedback';
import { openGame } from '@/lib/navigation';
import { MAX_NAME, MAX_STEPS, MAX_WORKOUTS, MIN_STEPS, nextDifficulty, type MyWorkout } from '@/progression/myWorkouts';
import { useHasPlus } from '@/store/entitlements';
import { useSettings } from '@/store/settings';
import { useWorkoutRun, useWorkouts } from '@/store/workouts';
import { colors, fonts, palette, radius, spacing, touchTarget } from '@/theme/tokens';

const DIFFICULTY_LABEL = { easy: 'Easy', medium: 'Medium', hard: 'Hard' } as const;

export default function MyWorkoutPage() {
  const plus = useHasPlus();
  const [editing, setEditing] = useState<MyWorkout | null>(null);
  if (!plus) {
    return (
      <PlusGate
        what="My workout"
        detail="Build workouts from your favorite games and play them back to back. Today’s workout on the Play tab is always free."
        backTo="/games"
      />
    );
  }
  return editing ? <Editor start={editing} onDone={() => setEditing(null)} /> : <WorkoutList onEdit={setEditing} />;
}

function begin(workout: MyWorkout) {
  haptic('tap');
  useWorkoutRun.getState().start(workout);
  openGame(workout.steps[0].gameId, { difficulty: workout.steps[0].difficulty, workout: true, autostart: true });
}

function WorkoutList({ onEdit }: { onEdit: (w: MyWorkout) => void }) {
  const workouts = useWorkouts((s) => s.workouts);
  const full = workouts.length >= MAX_WORKOUTS;
  return (
    <Screen contentStyle={{ gap: spacing.md }}>
      <PageHeader title="My workout" backTo="/games" />
      {workouts.length === 0 ? (
        <Card hue="sky" tone="tint" style={{ alignItems: 'center', gap: spacing.xs }}>
          <Mo mood="curious" size={100} />
          <AppText variant="heading" center>
            What shall we play?
          </AppText>
          <AppText center color={colors.textMuted}>
            {`Pick ${MIN_STEPS} to ${MAX_STEPS} games, choose how hard each one is, and play them in a row.`}
          </AppText>
        </Card>
      ) : null}
      {workouts.map((w) => (
        <Card key={w.id} style={{ gap: spacing.sm, padding: spacing.md }}>
          <View style={styles.head}>
            <View style={{ flex: 1 }}>
              <AppText variant="subheading" numberOfLines={1} style={{ fontFamily: fonts.black }}>
                {w.name}
              </AppText>
              <AppText variant="caption" color={colors.textMuted}>
                {`${w.steps.length} games`}
              </AppText>
            </View>
            <Button
              label="Edit"
              icon={Pencil}
              variant="secondary"
              size="md"
              onPress={() => onEdit(w)}
              accessibilityHint={`Changes ${w.name}`}
            />
            <Button
              label="Play"
              icon={Play}
              hue="sky"
              size="md"
              onPress={() => begin(w)}
              accessibilityHint={`Starts ${w.name}`}
            />
          </View>
          <View
            style={styles.arts}
            accessible
            accessibilityLabel={w.steps
              .map((s) => `${getGame(s.gameId)!.name}, ${DIFFICULTY_LABEL[s.difficulty]}`)
              .join('; ')}>
            {w.steps.map((s, i) => (
              <GameArt key={i} id={s.gameId} size={36} />
            ))}
          </View>
        </Card>
      ))}
      {full ? (
        <AppText variant="caption" center color={colors.textMuted}>
          {`That’s all ${MAX_WORKOUTS} spots. Edit or delete one to make a new workout.`}
        </AppText>
      ) : (
        <Button
          label="New workout"
          icon={Plus}
          variant={workouts.length === 0 ? 'primary' : 'secondary'}
          hue="sky"
          onPress={() => onEdit({ id: `w${Date.now()}`, name: `Workout ${workouts.length + 1}`, steps: [] })}
          fullWidth
        />
      )}
    </Screen>
  );
}

function Editor({ start, onDone }: { start: MyWorkout; onDone: () => void }) {
  const save = useWorkouts((s) => s.save);
  const remove = useWorkouts((s) => s.remove);
  const saved = useWorkouts((s) => s.workouts.some((w) => w.id === start.id));
  const difficulty = useSettings((s) => s.defaultDifficulty);
  const [name, setName] = useState(start.name);
  const [steps, setSteps] = useState(start.steps);
  const [deleting, setDeleting] = useState(false);
  const missing = MIN_STEPS - steps.length;

  return (
    <Screen
      contentStyle={{ gap: spacing.md }}
      footer={
        <View style={{ flexDirection: 'row', gap: spacing.sm }}>
          <Button label="Cancel" variant="secondary" onPress={onDone} style={{ flex: 1 }} />
          <Button
            label={missing > 0 ? `Add ${missing} more` : 'Save'}
            icon={missing > 0 ? undefined : Check}
            hue="sky"
            disabled={missing > 0}
            onPress={() => {
              save({ id: start.id, name, steps });
              onDone();
            }}
            style={{ flex: 1 }}
          />
        </View>
      }>
      <AppText variant="title">{saved ? 'Edit workout' : 'New workout'}</AppText>
      <View style={{ gap: spacing.xxs }}>
        <AppText variant="label">Name</AppText>
        <TextInput
          value={name}
          onChangeText={setName}
          maxLength={MAX_NAME}
          accessibilityLabel="Workout name"
          returnKeyType="done"
          style={styles.input}
        />
      </View>

      <View style={{ gap: spacing.xs }}>
        <AppText variant="heading">{`Games (${steps.length} of ${MAX_STEPS})`}</AppText>
        {steps.length === 0 ? (
          <AppText variant="label" color={colors.textMuted}>
            Tap games below to add them. You can add the same one twice.
          </AppText>
        ) : null}
        {steps.map((s, i) => {
          const game = getGame(s.gameId)!;
          return (
            <View key={i} style={styles.step}>
              <GameArt id={s.gameId} size={38} />
              <AppText variant="label" numberOfLines={1} style={{ flex: 1, fontFamily: fonts.heavy }}>
                {`${i + 1}. ${game.name}`}
              </AppText>
              <Bouncy
                accessibilityRole="button"
                accessibilityLabel={`${game.name} difficulty: ${DIFFICULTY_LABEL[s.difficulty]}`}
                accessibilityHint="Changes the difficulty"
                onPress={() => {
                  haptic('tap');
                  setSteps((all) =>
                    all.map((x, j) => (j === i ? { ...x, difficulty: nextDifficulty(x.difficulty) } : x)),
                  );
                }}
                style={styles.difficulty}>
                <AppText variant="caption" color={palette.sky.deep} style={{ fontFamily: fonts.black }}>
                  {DIFFICULTY_LABEL[s.difficulty]}
                </AppText>
              </Bouncy>
              <Bouncy
                disabled={i === 0}
                accessibilityRole="button"
                accessibilityLabel={`Move ${game.name} up`}
                onPress={() => setSteps((all) => all.map((x, j) => (j === i - 1 ? all[i] : j === i ? all[i - 1] : x)))}
                style={[styles.small, i === 0 && { opacity: 0.25 }]}>
                <ArrowUp size={18} color={colors.text} strokeWidth={2.6} />
              </Bouncy>
              <Bouncy
                accessibilityRole="button"
                accessibilityLabel={`Remove ${game.name}`}
                onPress={() => setSteps((all) => all.filter((_, j) => j !== i))}
                style={styles.small}>
                <X size={18} color={colors.text} strokeWidth={2.6} />
              </Bouncy>
            </View>
          );
        })}
      </View>

      {steps.length < MAX_STEPS ? (
        <View style={{ gap: spacing.xs }}>
          <AppText variant="heading">Add a game</AppText>
          <View style={styles.picker}>
            {GAMES.map((g) => (
              <View key={g.id} style={styles.pickCell}>
                <Bouncy
                  scaleTo={0.92}
                  accessibilityRole="button"
                  accessibilityLabel={`Add ${g.name}`}
                  onPress={() => {
                    haptic('tap');
                    setSteps((all) => (all.length < MAX_STEPS ? [...all, { gameId: g.id, difficulty }] : all));
                  }}
                  style={styles.pick}>
                  <GameArt id={g.id} size={40} />
                  <AppText
                    variant="caption"
                    center
                    numberOfLines={2}
                    style={{ fontFamily: fonts.bold, lineHeight: 15 }}>
                    {g.name}
                  </AppText>
                </Bouncy>
              </View>
            ))}
          </View>
        </View>
      ) : null}

      {saved ? (
        <Button
          label="Delete this workout"
          icon={Trash2}
          variant="ghost"
          hue="coral"
          size="md"
          onPress={() => setDeleting(true)}
        />
      ) : null}
      <Dialog
        visible={deleting}
        title={`Delete ${start.name}?`}
        message="Your scores and history stay as they are."
        confirmLabel="Delete workout"
        cancelLabel="Keep it"
        destructive
        onCancel={() => setDeleting(false)}
        onConfirm={() => {
          remove(start.id);
          onDone();
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  arts: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  input: {
    minHeight: touchTarget,
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
    fontFamily: fonts.heavy,
    fontSize: 16,
    color: colors.text,
  },
  step: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    padding: spacing.xs,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  difficulty: {
    minWidth: 72,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.sm,
    backgroundColor: palette.sky.soft,
  },
  small: { width: 36, height: 44, alignItems: 'center', justifyContent: 'center' },
  picker: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -spacing.xxs, rowGap: spacing.xs },
  pickCell: { width: '25%', paddingHorizontal: spacing.xxs },
  pick: {
    minHeight: 88,
    alignItems: 'center',
    gap: 4,
    paddingVertical: spacing.xs,
    paddingHorizontal: 2,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
});
