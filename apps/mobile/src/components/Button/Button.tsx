import { ActivityIndicator, Pressable } from 'react-native';

import { ThemedText } from '@/components/ThemedText/ThemedText';
import { useTheme } from '@/hooks/useTheme';

const variants = {
  primary: { box: 'bg-primary active:bg-primary-pressed', text: 'on-primary' },
  secondary: { box: 'border border-border active:bg-surface', text: 'primary' },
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
  const { box, text } = variants[variant];

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: loading, busy: loading }}
      className={`h-12 flex-row items-center justify-center gap-sm rounded-md px-lg ${box} ${loading ? 'opacity-90' : ''}`}
      disabled={loading}
      onPress={onPress}
    >
      {loading && (
        <ActivityIndicator
          size="small"
          color={variant === 'primary' ? theme['on-primary'] : theme['text-primary']}
        />
      )}
      <ThemedText variant="button" color={text}>
        {loading ? loadingLabel : label}
      </ThemedText>
    </Pressable>
  );
}
