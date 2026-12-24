import { router } from 'expo-router';
import { ArrowRight } from 'lucide-react-native';

import { ChooseStudent } from '@/components/student/ChooseStudent';
import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { useWardrobe } from '@/store/wardrobe';

/** Asked once, for players who started before there were students. New players choose in the welcome. */
export default function PickStudent() {
  return (
    <Screen
      contentStyle={{ flexGrow: 1, justifyContent: 'center' }}
      footer={
        <Button
          label="That’s me!"
          iconRight={ArrowRight}
          onPress={() => {
            useWardrobe.getState().choose();
            router.replace('/home');
          }}
          fullWidth
        />
      }>
      <ChooseStudent />
    </Screen>
  );
}
