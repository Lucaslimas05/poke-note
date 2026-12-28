import * as SecureStore from 'expo-secure-store';
import { Appearance, Platform } from 'react-native';

export type ThemeName = 'dark' | 'light';

const THEME_KEY = 'theme';

/** Na web não dá para forçar o tema: ela segue o navegador. */
export const canChooseTheme = Platform.OS !== 'web';

function getSavedTheme(): ThemeName {
  try {
    // Leitura síncrona: o tema já está certo no primeiro desenho, sem piscar.
    return SecureStore.getItem(THEME_KEY) === 'light' ? 'light' : 'dark';
  } catch (error) {
    console.warn('Falha ao ler o tema', error);
    return 'dark';
  }
}

/** Aplica o tema escolhido no aparelho. Sem escolha, o escuro, seja qual for o do sistema. */
export function applySavedTheme() {
  if (canChooseTheme) Appearance.setColorScheme(getSavedTheme());
}

/** Troca o tema na hora e guarda a escolha, que é do aparelho: continua depois de sair da conta. */
export function chooseTheme(theme: ThemeName) {
  Appearance.setColorScheme(theme);
  SecureStore.setItemAsync(THEME_KEY, theme).catch((error) =>
    console.warn('Falha ao gravar o tema', error),
  );
}
