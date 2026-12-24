import { router, type Href } from 'expo-router';
import { Sparkles } from 'lucide-react-native';

import { Mo } from '@/components/Mo';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { colors } from '@/theme/tokens';

/** Shown when someone opens a Plus page without Plus. Says what it is and lets them go straight back. */
export function PlusGate({
  what,
  detail = 'All seven games, the first two lands and your daily workout stay free.',
  backTo,
}: {
  what: string;
  detail?: string;
  backTo: Href;
}) {
  return (
    <Screen contentStyle={{ alignItems: 'center', justifyContent: 'center', flex: 1 }}>
      <Mo mood="curious" size={140} />
      <AppText variant="heading" center>
        {`${what} is part of Thinkle Plus`}
      </AppText>
      <AppText center color={colors.textMuted}>
        {detail}
      </AppText>
      <Button label="See what’s in Plus" icon={Sparkles} onPress={() => router.push('/plus')} />
      <Button
        label="Back"
        variant="ghost"
        size="md"
        onPress={() => (router.canGoBack() ? router.back() : router.replace(backTo))}
      />
    </Screen>
  );
}
