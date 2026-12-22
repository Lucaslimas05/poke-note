import { CircleAlert } from 'lucide-react-native';
import { View } from 'react-native';

import { ThemedText } from '@/components/ThemedText/ThemedText';
import { useTheme } from '@/hooks/useTheme';

/** Erro geral de um formulário, acima do botão de envio. */
export function ErrorBanner({ message }: { message: string }) {
  const theme = useTheme();

  return (
    <View
      accessibilityRole="alert"
      accessibilityLiveRegion="assertive"
      className="flex-row items-center gap-sm rounded-md border border-result-loss bg-result-loss-bg p-md"
    >
      <CircleAlert size={18} color={theme['result-loss-text']} />
      <ThemedText variant="caption" color="loss" className="flex-1">
        {message}
      </ThemedText>
    </View>
  );
}
