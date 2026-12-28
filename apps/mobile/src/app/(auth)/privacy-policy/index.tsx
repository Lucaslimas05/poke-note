import { useRouter } from 'expo-router';

import { PrivacyPolicyScreen } from '@/screens/PrivacyPolicy/PrivacyPolicyScreen';

export default function RegisterPrivacyPolicyRoute() {
  const router = useRouter();

  return (
    <PrivacyPolicyScreen
      leading={{ icon: 'close', label: 'Fechar', onPress: () => router.dismissTo('/register') }}
    />
  );
}
