import { ActivityIndicator, Pressable } from 'react-native';

import { ThemedText } from '@/components/ThemedText/ThemedText';
import { useTheme } from '@/hooks/useTheme';

const variants = {
  primary: {
    box: 'bg-primary active:bg-primary-pressed',
    text: 'on-primary',
    spinner: 'on-primary',
  },
  secondary: {
    box: 'border border-border active:bg-surface',
    text: 'primary',
    spinner: 'text-primary',
  },
  danger: { box: 'bg-result-loss active:opacity-80', text: 'on-danger', spinner: 'on-danger' },
} as const;

type ButtonProps = {
  label: string;
  onPress: () => void;
  variant?: keyof typeof variants;
  loading?: boolean;
  /** Texto durante o envio ("Entrando…"). */
  loadingLabel?: string;
};

export function Button({
  label,
  onPress,
  variant = 'primary',
  loading = false,
  loadingLabel = label,
}: ButtonProps) {
  const theme = useTheme();
  const { box, text, spinner } = variants[variant];

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: loading, busy: loading }}
      className={`h-12 flex-row items-center justify-center gap-sm rounded-md px-lg ${box} ${loading ? 'opacity-90' : ''}`}
      disabled={loading}
      onPress={onPress}
    >
      {loading && <ActivityIndicator size="small" color={theme[spinner]} />}
      <ThemedText variant="button" color={text}>
        {loading ? loadingLabel : label}
      </ThemedText>
    </Pressable>
  );
}
