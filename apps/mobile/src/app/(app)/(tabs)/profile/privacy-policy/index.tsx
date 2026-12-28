import { useRouter } from 'expo-router';

import { PrivacyPolicyScreen } from '@/screens/PrivacyPolicy/PrivacyPolicyScreen';

export default function ProfilePrivacyPolicyRoute() {
  const router = useRouter();

  return (
    <PrivacyPolicyScreen
      leading={{
        icon: 'back',
        label: 'Voltar para o perfil',
        onPress: () => router.dismissTo('/profile'),
      }}
    />
  );
}
