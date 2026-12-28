import { zodResolver } from '@hookform/resolvers/zod';
import { LoginInput } from '@pokenote/contracts';
import { useRouter } from 'expo-router';
import { useForm } from 'react-hook-form';
import { View } from 'react-native';

import { useLogin } from '@/api/auth';
import { getErrorMessage } from '@/api/errors';
import { BrandIcon } from '@/components/BrandIcon/BrandIcon';
import { Button } from '@/components/Button/Button';
import { ErrorBanner } from '@/components/ErrorBanner/ErrorBanner';
import { FormScreen } from '@/components/FormScreen/FormScreen';
import { FormTextField } from '@/components/FormTextField/FormTextField';
import { LinkPrompt } from '@/components/LinkPrompt/LinkPrompt';
import { ThemedText } from '@/components/ThemedText/ThemedText';

export function LoginScreen() {
  const router = useRouter();
  const login = useLogin();
  const { control, handleSubmit, setFocus } = useForm({
    resolver: zodResolver(LoginInput),
    defaultValues: { email: '', password: '' },
  });

  const submit = handleSubmit((input) => {
    // O "concluir" do teclado não passa pelo botão desabilitado.
    if (!login.isPending) login.mutate(input);
  });

  return (
    <FormScreen
      footer={
        <LinkPrompt
          text="Não tem conta?"
          action="Criar conta"
          onPress={() => router.push('/register')}
        />
      }
    >
      <View className="items-center gap-md pb-[32px] pt-[48px]">
        <BrandIcon />
        <View className="items-center gap-xs">
          <ThemedText variant="title-1" accessibilityRole="header">
            PokeNote
          </ThemedText>
          <ThemedText color="secondary">Seu diário de partidas e matchups</ThemedText>
        </View>
      </View>

      <View className="gap-lg">
        <FormTextField
          control={control}
          name="email"
          label="E-mail"
          placeholder="voce@exemplo.com"
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={() => setFocus('password')}
        />
        <FormTextField
          control={control}
          name="password"
          label="Senha"
          placeholder="Sua senha"
          password
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="current-password"
          returnKeyType="done"
          onSubmitEditing={() => submit()}
        />
        {login.error && <ErrorBanner message={getErrorMessage(login.error)} />}
        <View className="pt-sm">
          <Button
            label="Entrar"
            loadingLabel="Entrando…"
            loading={login.isPending}
            onPress={() => submit()}
          />
        </View>
      </View>
    </FormScreen>
  );
}
