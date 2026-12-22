import { Linking } from 'react-native';

import { ThemedText } from '@/components/ThemedText/ThemedText';
import { PRIVACY_POLICY_URL } from '@/constants/env';

/** Some enquanto a política não tem URL: não dá para pedir concordância com o que não se pode ler. */
export function PrivacyNote() {
  const url = PRIVACY_POLICY_URL;
  if (!url) return null;

  return (
    <ThemedText variant="caption">
      Ao criar sua conta, você concorda com a nossa{' '}
      <ThemedText
        variant="caption"
        color="link"
        accessibilityRole="link"
        onPress={() => Linking.openURL(url)}
      >
        Política de privacidade
      </ThemedText>
      .
    </ThemedText>
  );
}
