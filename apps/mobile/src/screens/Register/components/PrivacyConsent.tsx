import { useRouter } from 'expo-router';
import { useController, type Control } from 'react-hook-form';
import { Pressable } from 'react-native';

import { Checkbox } from '@/components/Checkbox/Checkbox';
import { ThemedText } from '@/components/ThemedText/ThemedText';

import type { RegisterForm } from '../validations/registerForm';

/** Aceite obrigatório da política, com o link que a abre por cima do cadastro. */
export function PrivacyConsent({ control }: { control: Control<RegisterForm> }) {
  const router = useRouter();
  const { field, fieldState } = useController({ control, name: 'acceptedPrivacy' });

  return (
    <Checkbox
      checked={field.value}
      onChange={field.onChange}
      text="Li e aceito a"
      accessibilityLabel="Li e aceito a política de privacidade"
      error={fieldState.error?.message}
      trailing={
        <Pressable
          accessibilityRole="link"
          className="min-h-12 justify-center px-xs active:opacity-70"
          onPress={() => router.push('/privacy-policy')}
        >
          <ThemedText variant="caption" color="link">
            política de privacidade
          </ThemedText>
        </Pressable>
      }
    />
  );
}
