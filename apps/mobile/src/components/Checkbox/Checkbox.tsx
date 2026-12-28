import { Check } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import { ThemedText } from '@/components/ThemedText/ThemedText';
import { useTheme } from '@/hooks/useTheme';

type CheckboxProps = {
  checked: boolean;
  onChange: (checked: boolean) => void;
  /** Texto que marca a caixa ao ser tocado. */
  text: string;
  /** Frase completa para o leitor de tela, quando `text` continua em `trailing`. */
  accessibilityLabel?: string;
  /** Continuação do texto que não marca a caixa, como um link. */
  trailing?: ReactNode;
  error?: string;
};

export function Checkbox({
  checked,
  onChange,
  text,
  accessibilityLabel = text,
  trailing,
  error,
}: CheckboxProps) {
  const theme = useTheme();
  const boxColor = checked
    ? 'border-primary bg-primary'
    : error
      ? 'border-result-loss bg-surface-raised'
      : 'border-border bg-surface-raised';

  return (
    <View>
      <View className="flex-row flex-wrap items-center">
        <Pressable
          accessibilityRole="checkbox"
          accessibilityLabel={accessibilityLabel}
          accessibilityHint={error}
          accessibilityState={{ checked }}
          className="min-h-12 flex-row items-center gap-md active:opacity-70"
          onPress={() => onChange(!checked)}
        >
          <View className={`h-6 w-6 items-center justify-center rounded-sm border ${boxColor}`}>
            {checked && <Check size={16} strokeWidth={3} color={theme['on-primary']} />}
          </View>
          <ThemedText variant="caption">{text}</ThemedText>
        </Pressable>
        {trailing}
      </View>
      {error && (
        <ThemedText variant="caption" color="danger" accessibilityLiveRegion="polite">
          {error}
        </ThemedText>
      )}
    </View>
  );
}
