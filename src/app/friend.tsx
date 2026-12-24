import { useLocalSearchParams } from 'expo-router';

import { OnlineScreen } from '@/components/friend/OnlineScreen';

export default function Friend() {
  const { code } = useLocalSearchParams<{ code?: string }>();
  return <OnlineScreen code={code} />;
}
