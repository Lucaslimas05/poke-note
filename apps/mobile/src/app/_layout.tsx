import '@/global.css';

import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { Rajdhani_500Medium } from '@expo-google-fonts/rajdhani/500Medium';
import { Rajdhani_600SemiBold } from '@expo-google-fonts/rajdhani/600SemiBold';
import { QueryClientProvider } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useLayoutEffect } from 'react';
import { Appearance, Platform } from 'react-native';

import { queryClient } from '@/api/queryClient';
import { AppThemeProvider } from '@/global/theme/AppThemeProvider';
import { restoreSession, useSessionStatus } from '@/store/session';

SplashScreen.preventAutoHideAsync();
restoreSession();

export default function RootLayout() {
  // O tema escuro é o padrão do app, seja qual for o do aparelho. Fica na montagem, e não solto no
  // módulo, porque o Android volta ao tema do sistema quando recria a Activity (sair com "voltar"
  // e reabrir) sem recarregar o JS. Na web não dá para forçar: ela segue o navegador.
  useLayoutEffect(() => {
    if (Platform.OS !== 'web') Appearance.setColorScheme('dark');
  }, []);

  const [fontsLoaded, fontsError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Rajdhani_500Medium,
    Rajdhani_600SemiBold,
  });

  const session = useSessionStatus();

  // Com erro, segue com a fonte do sistema: melhor do que prender o app na splash.
  const ready = (fontsLoaded || fontsError !== null) && session !== 'loading';

  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) return null;

  return (
    <QueryClientProvider client={queryClient}>
      <AppThemeProvider>
        {/* A sessão decide qual grupo existe: entrar e sair só mudam a sessão, sem navegar à mão. */}
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Protected guard={session === 'signedIn'}>
            <Stack.Screen name="(app)" />
          </Stack.Protected>
          <Stack.Protected guard={session === 'signedOut'}>
            <Stack.Screen name="(auth)" />
          </Stack.Protected>
        </Stack>
      </AppThemeProvider>
    </QueryClientProvider>
  );
}
