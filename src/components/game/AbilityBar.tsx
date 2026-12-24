import { AlarmClockPlus, Snowflake, Turtle, type LucideIcon } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { colors, fonts, palette, type Hue } from '@/theme/tokens';
import { AppText } from '../ui/AppText';
import { Bouncy } from '../ui/Bouncy';

export type ActiveAbility = 'boost' | 'freeze' | 'calm';

export interface AbilitySlot {
  id: ActiveAbility;
  /** Uses left this round. */
  left: number;
  /** True while the ability's effect is running (Freeze, Calm Clock). */
  active?: boolean;
}

const LOOK: Record<ActiveAbility, { icon: LucideIcon; hue: Hue; name: string; hint: string }> = {
  boost: { icon: AlarmClockPlus, hue: 'mint', name: 'Time Boost', hint: 'Adds a few seconds' },
  freeze: { icon: Snowflake, hue: 'sky', name: 'Freeze', hint: 'Stops the clock for a few seconds' },
  calm: { icon: Turtle, hue: 'grape', name: 'Calm Clock', hint: 'Slows the clock to normal speed for a while' },
};

/**
 * Round buttons for the Rush abilities earned by levelling up. They sit beside the time bar,
 * so they add almost no height to the game screen. Each shows how many uses are left.
 */
export function AbilityBar({ slots, onUse }: { slots: AbilitySlot[]; onUse: (id: ActiveAbility) => void }) {
  return (
    <View style={styles.row}>
      {slots.map((slot) => {
        const look = LOOK[slot.id];
        const h = palette[look.hue];
        const Icon = look.icon;
        const spent = slot.left <= 0 && !slot.active;
        return (
          <Bouncy
            key={slot.id}
            scaleTo={0.86}
            disabled={slot.left <= 0 || slot.active}
            onPress={() => onUse(slot.id)}
            accessibilityRole="button"
            accessibilityLabel={`${look.name}, ${slot.active ? 'working now' : `${slot.left} left`}`}
            accessibilityHint={look.hint}
            accessibilityState={{ disabled: slot.left <= 0 || slot.active }}
            style={[
              styles.btn,
              { backgroundColor: slot.active ? h.deep : spent ? colors.surfaceMuted : h.soft, borderColor: h.base },
              spent && { opacity: 0.45, borderColor: colors.border },
            ]}>
            <Icon size={18} color={slot.active ? '#FFFFFF' : spent ? colors.textMuted : h.deep} strokeWidth={2.6} />
            {slot.left > 0 ? (
              <View style={[styles.count, { backgroundColor: h.deep }]}>
                <AppText variant="caption" color="#FFFFFF" style={styles.countText}>
                  {slot.left}
                </AppText>
              </View>
            ) : null}
          </Bouncy>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 6 },
  btn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  count: {
    position: 'absolute',
    top: -6,
    right: -6,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 2,
  },
  countText: { fontFamily: fonts.black, fontSize: 10, lineHeight: 12 },
});
