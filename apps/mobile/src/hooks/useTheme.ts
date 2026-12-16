import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/useColorScheme';

/** Paleta do tema ativo, para APIs que exigem a cor em JS. Nos componentes, preferir as classes. */
export function useTheme() {
  return Colors[useColorScheme() === 'light' ? 'light' : 'dark'];
}
