import { Check } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { StudentFace } from '@/components/Student';
import { AppText } from '@/components/ui/AppText';
import { Bouncy } from '@/components/ui/Bouncy';
import { haptic, playSound } from '@/lib/feedback';
import { HAIR_COLORS, SKIN_COLORS, STUDENTS, WARDROBE, type Outfit } from '@/student/wardrobe';
import { colors, fonts, palette, radius, spacing } from '@/theme/tokens';

/** Who the student is: boy or girl to start from, then skin, hair and hair color in any mix. All free. */
export function StudentPicker({ look, onChange }: { look: Outfit; onChange: (piece: Partial<Outfit>) => void }) {
  const { width, height } = useWindowDimensions();
  // How big a color or a face in the lists is: six of them fit across every phone.
  const spot = width >= 390 ? 46 : width >= 350 ? 41 : 34;
  const round = { width: spot, height: spot, borderRadius: spot / 2 };
  const pick = (piece: Partial<Outfit>) => {
    haptic('tap');
    playSound('tap');
    onChange(piece);
  };
  // Faces in the list show hair and skin only, so a hat never hides the difference.
  const bare: Outfit = { ...look, hat: 'none', glasses: 'none' };

  return (
    <View style={[styles.all, height < 700 && { gap: spacing.xs }]}>
      <View style={styles.starts} accessibilityRole="radiogroup" accessibilityLabel="Start from">
        {STUDENTS.map(({ name, look: start }) => {
          const selected = look.wears === start.wears;
          return (
            <Bouncy
              key={name}
              scaleTo={0.95}
              accessibilityRole="radio"
              accessibilityState={{ selected, checked: selected }}
              accessibilityLabel={name}
              onPress={() => pick(start)}
              style={[styles.start, selected && styles.selected]}>
              <Quiet>
                <StudentFace size={44} outfit={{ ...bare, ...start }} background={palette.sky.soft} />
              </Quiet>
              <AppText variant="subheading" style={{ flex: 1, fontFamily: fonts.black }}>
                {name}
              </AppText>
              {selected ? <Tick /> : null}
            </Bouncy>
          );
        })}
      </View>

      <Row title="Skin">
        {WARDROBE.skin.map(({ id, name }) => (
          <Option key={id} name={name} selected={look.skin === id} onPress={() => pick({ skin: id })}>
            <View style={[styles.swatch, round, { backgroundColor: SKIN_COLORS[id] }]} />
          </Option>
        ))}
      </Row>
      <Row title="Hair">
        {WARDROBE.hair.map(({ id, name }) => (
          <Option key={id} name={name} selected={look.hair === id} onPress={() => pick({ hair: id })}>
            <Quiet>
              <StudentFace size={spot} outfit={{ ...bare, hair: id }} background={palette.sky.soft} />
            </Quiet>
          </Option>
        ))}
      </Row>
      <Row title="Hair color">
        {WARDROBE.hairColor.map(({ id, name }) => (
          <Option key={id} name={name} selected={look.hairColor === id} onPress={() => pick({ hairColor: id })}>
            <View style={[styles.swatch, round, { backgroundColor: HAIR_COLORS[id] }]} />
          </Option>
        ))}
      </Row>
    </View>
  );
}

/** Pictures inside a labelled button stay out of the way of screen readers. */
function Quiet({ children }: { children: ReactNode }) {
  return (
    <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {children}
    </View>
  );
}

function Row({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.row}>
      <AppText variant="label" style={{ fontFamily: fonts.heavy }}>
        {title}
      </AppText>
      <View style={styles.options} accessibilityRole="radiogroup" accessibilityLabel={title}>
        {children}
      </View>
    </View>
  );
}

function Option({
  name,
  selected,
  onPress,
  children,
}: {
  name: string;
  selected: boolean;
  onPress: () => void;
  children: ReactNode;
}) {
  return (
    <Bouncy
      scaleTo={0.9}
      accessibilityRole="radio"
      accessibilityState={{ selected, checked: selected }}
      accessibilityLabel={name}
      hitSlop={3}
      onPress={onPress}
      style={[styles.option, selected && { borderColor: colors.primary }]}>
      {children}
      {selected ? (
        <View style={styles.corner}>
          <Tick />
        </View>
      ) : null}
    </Bouncy>
  );
}

function Tick() {
  return (
    <View style={styles.tick}>
      <Check size={12} color="#FFFFFF" strokeWidth={3.5} />
    </View>
  );
}

const styles = StyleSheet.create({
  all: { alignSelf: 'stretch', gap: spacing.sm },
  starts: { flexDirection: 'row', gap: spacing.xs },
  start: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    padding: 8,
    borderRadius: radius.md,
    borderWidth: 2.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  selected: { borderColor: colors.primary, backgroundColor: palette.lavender.soft },
  row: { gap: 4 },
  options: { flexDirection: 'row', gap: 4 },
  option: { padding: 2, borderRadius: radius.pill, borderWidth: 2.5, borderColor: 'transparent' },
  swatch: { borderWidth: 1.5, borderColor: 'rgba(48,48,71,0.18)' },
  corner: { position: 'absolute', right: -3, top: -3 },
  tick: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.primary,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
