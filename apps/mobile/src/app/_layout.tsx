import '@/global.css';

import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { Rajdhani_500Medium } from '@expo-google-fonts/rajdhani/500Medium';
import { Rajdhani_600SemiBold } from '@expo-google-fonts/rajdhani/600SemiBold';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useLayoutEffect } from 'react';
import { Appearance, Platform } from 'react-native';

import { AppThemeProvider } from '@/components/AppThemeProvider';

SplashScreen.preventAutoHideAsync();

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

  // Com erro, segue com a fonte do sistema: melhor do que prender o app na splash.
  const ready = fontsLoaded || fontsError !== null;

  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) return null;

  return (
    <AppThemeProvider>
      <Stack screenOptions={{ headerShown: false }} />
    </AppThemeProvider>
  );
}
