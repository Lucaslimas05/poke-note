import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';
import { useEffect } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { Pressable, View } from 'react-native';

import { useRegister } from '@/api/auth';
import { ApiError, getErrorMessage } from '@/api/errors';
import { Button } from '@/components/Button/Button';
import { ErrorBanner } from '@/components/ErrorBanner/ErrorBanner';
import { FormScreen } from '@/components/FormScreen/FormScreen';
import { FormTextField } from '@/components/FormTextField/FormTextField';
import { LinkPrompt } from '@/components/LinkPrompt/LinkPrompt';
import { ThemedText } from '@/components/ThemedText/ThemedText';
import { useTheme } from '@/hooks/useTheme';

import { PrivacyConsent } from './components/PrivacyConsent';
import { registerFormSchema } from './validations/registerForm';

const isEmailTaken = (error: unknown) => error instanceof ApiError && error.code === 'EMAIL_TAKEN';

export function RegisterScreen() {
  const router = useRouter();
  const theme = useTheme();
  const register = useRegister();
  const { control, getValues, handleSubmit, setError, setFocus, trigger } = useForm({
    resolver: zodResolver(registerFormSchema),
    defaultValues: {
      displayName: '',
      email: '',
      password: '',
      confirmPassword: '',
      acceptedPrivacy: false,
    },
    // Valida ao sair do campo e, depois disso, a cada tecla.
    mode: 'onTouched',
  });

  // Mudar a senha depois de repeti-la precisa refazer a comparação, que é erro do outro campo.
  const password = useWatch({ control, name: 'password' });
  useEffect(() => {
    if (getValues('confirmPassword')) trigger('confirmPassword');
  }, [password, getValues, trigger]);

  const submit = handleSubmit(({ displayName, email, password }) => {
    // O "concluir" do teclado não passa pelo botão desabilitado.
    if (register.isPending) return;
    register.mutate(
      { displayName, email, password },
      {
        onError: (error) => {
          if (isEmailTaken(error)) {
            setError('email', { message: 'Este e-mail já está em uso' }, { shouldFocus: true });
          }
        },
      },
    );
  });

  const backToLogin = () => router.dismissTo('/login');

  return (
    <FormScreen
      footer={<LinkPrompt text="Já tenho conta." action="Entrar" onPress={backToLogin} />}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Voltar para o login"
        className="-ml-[12px] h-12 w-12 items-center justify-center rounded-full active:bg-surface"
        onPress={backToLogin}
      >
        <ArrowLeft size={24} strokeWidth={1.75} color={theme['text-primary']} />
      </Pressable>

      <View className="gap-xs pb-xl pt-sm">
        <ThemedText variant="title-1" accessibilityRole="header">
          Criar conta
        </ThemedText>
        <ThemedText color="secondary">Registre suas partidas e acompanhe seus matchups.</ThemedText>
      </View>

      <View className="gap-lg">
        <FormTextField
          control={control}
          name="displayName"
          label="Nome de exibição"
          placeholder="Como você quer ser chamado"
          maxLength={30}
          autoCapitalize="words"
          autoComplete="name"
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={() => setFocus('email')}
        />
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
          placeholder="Crie uma senha"
          password
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="new-password"
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={() => setFocus('confirmPassword')}
        />
        <FormTextField
          control={control}
          name="confirmPassword"
          label="Confirmar senha"
          placeholder="Repita a senha"
          password
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="new-password"
          returnKeyType="done"
          onSubmitEditing={() => submit()}
        />
        <PrivacyConsent control={control} />
        {register.error && !isEmailTaken(register.error) && (
          <ErrorBanner message={getErrorMessage(register.error)} />
        )}
        <View className="pt-sm">
          <Button
            label="Criar conta"
            loadingLabel="Criando conta…"
            loading={register.isPending}
            onPress={() => submit()}
          />
        </View>
      </View>
    </FormScreen>
  );
}
