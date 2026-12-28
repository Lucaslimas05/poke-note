import type { PropsWithChildren } from 'react';
import { View } from 'react-native';

import { ThemedText } from '@/components/ThemedText/ThemedText';

/** Rótulo e cartão com os itens de um grupo (`<ListRow>`). */
export function Section({ label, children }: PropsWithChildren<{ label: string }>) {
  return (
    <View className="gap-sm">
      <ThemedText variant="label" accessibilityRole="header">
        {label}
      </ThemedText>
      <View className="rounded-lg border border-border bg-surface shadow-card dark:shadow-none">
        {children}
      </View>
    </View>
  );
}
