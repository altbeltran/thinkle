import { Wifi } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { Student } from '@/components/Student';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { useOnline } from '@/store/online';
import { colors, fonts, spacing } from '@/theme/tokens';

const FACTS: [string, string][] = [
  ['You get a made-up name', 'Like “Clever Mango”. Your real name is never asked for.'],
  [
    'No chat',
    'Quick match pairs you with someone you don’t know. They see your made-up name, your student’s look, your rank and your results, nothing else.',
  ],
  [
    'What our server sees',
    'Your made-up name, your student’s look, your answers and your internet address, only while you’re connected. Your MMR is saved on your phone. The server remembers it for up to two days, under a random number.',
  ],
];

/** Shown once, before anything is sent anywhere. The rest of Thinkle never needs this. */
export function TurnOnOnline() {
  const turnOn = useOnline((s) => s.turnOn);
  return (
    <>
      <View style={styles.hero}>
        <Student mood="excited" size={136} />
        <AppText center color={colors.textMuted}>
          Play a friend, or someone new. You both get the same questions at the same time, each on your own phone.
        </AppText>
      </View>
      <Card style={{ gap: spacing.md }}>
        {FACTS.map(([title, body]) => (
          <View key={title} style={{ gap: 2 }}>
            <AppText variant="label" style={{ fontFamily: fonts.black }}>
              {title}
            </AppText>
            <AppText variant="label" color={colors.textMuted}>
              {body}
            </AppText>
          </View>
        ))}
      </Card>
      <Button label="Turn on online play" icon={Wifi} hue="mint" onPress={turnOn} fullWidth />
      <AppText variant="caption" center color={colors.textMuted}>
        You can turn it off again at any time.
      </AppText>
    </>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center', gap: spacing.xs },
});
