import { useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { Student } from '@/components/Student';
import { AppText } from '@/components/ui/AppText';
import { useOutfit, useWardrobe } from '@/store/wardrobe';
import { colors, fonts, spacing } from '@/theme/tokens';
import { StudentPicker } from './StudentPicker';

/** "Who are you?" The first time a player picks their student. Every tap is kept right away. */
export function ChooseStudent({ alone = false }: { /** Without Mo, who has yet to be found. */ alone?: boolean }) {
  // On short phones the student stands beside the words, so every choice fits on one screen.
  const short = useWindowDimensions().height < 700;
  const look = useOutfit();
  const wear = useWardrobe((s) => s.wear);
  const [picks, setPicks] = useState(0);
  return (
    <View style={[styles.all, short && { gap: spacing.xs }]}>
      <View style={[styles.hero, short && styles.beside]}>
        <Student mood={picks ? 'excited' : 'happy'} size={short ? 96 : 180} mo={!alone} cheerKey={picks} />
        <View style={[styles.words, short && { flex: 1 }]}>
          <AppText variant={short ? 'heading' : 'title'} center={!short} style={{ fontFamily: fonts.black }}>
            Who are you?
          </AppText>
          <AppText variant={short ? 'label' : 'body'} center={!short} color={colors.textMuted}>
            {short
              ? 'You can change this any time in Profile.'
              : 'Pick your student. You can change this any time in Profile.'}
          </AppText>
        </View>
      </View>
      <StudentPicker
        look={look}
        onChange={(piece) => {
          wear({ ...look, ...piece });
          setPicks((n) => n + 1);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  all: { alignSelf: 'stretch', alignItems: 'center', gap: spacing.md },
  hero: { alignItems: 'center', gap: spacing.md },
  beside: { flexDirection: 'row', alignSelf: 'stretch', gap: spacing.sm },
  words: { gap: 4 },
});
