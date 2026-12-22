import { DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { VariableContextProvider } from 'nativewind';
import type { PropsWithChildren } from 'react';

import { Colors, type ThemePalette } from '@/constants/theme';
import { useColorScheme } from '@/hooks/useColorScheme';

type CssVariables = Record<`--${string}`, string>;

function toCssVariables(palette: ThemePalette): CssVariables {
  return Object.fromEntries(Object.entries(palette).map(([token, color]) => [`--${token}`, color]));
}

function toNavigationTheme(base: typeof DarkTheme, palette: ThemePalette): typeof DarkTheme {
  return {
    ...base,
    colors: {
      primary: palette['tab-active'],
      background: palette.bg,
      card: palette.surface,
      text: palette['text-primary'],
      border: palette.border,
      notification: palette.primary,
    },
  };
}

const themes = {
  dark: {
    variables: toCssVariables(Colors.dark),
    navigation: toNavigationTheme(DarkTheme, Colors.dark),
  },
  light: {
    variables: toCssVariables(Colors.light),
    navigation: toNavigationTheme(DefaultTheme, Colors.light),
  },
};

/** Entrega a paleta do tema ativo às classes do NativeWind, à navegação e à status bar. */
export function AppThemeProvider({ children }: PropsWithChildren) {
  const scheme = useColorScheme() === 'light' ? 'light' : 'dark';
  const { variables, navigation } = themes[scheme];

  return (
    <VariableContextProvider value={variables}>
      <ThemeProvider value={navigation}>
        {children}
        <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      </ThemeProvider>
    </VariableContextProvider>
  );
}
