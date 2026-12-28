import { ArrowLeft, X } from 'lucide-react-native';
import type { PropsWithChildren } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/ThemedText/ThemedText';
import { useTheme } from '@/hooks/useTheme';

const leadingIcons = { back: ArrowLeft, close: X } as const;

type ScrollScreenProps = PropsWithChildren<{
  title: string;
  /** Botão à esquerda do título. Sem ele, a tela é a principal de uma aba. */
  leading?: { icon: keyof typeof leadingIcons; label: string; onPress: () => void };
}>;

/** Base das telas da área logada: cabeçalho fixo com o título e conteúdo que rola. */
export function ScrollScreen({ title, leading, children }: ScrollScreenProps) {
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const LeadingIcon = leading && leadingIcons[leading.icon];

  return (
    <View className="flex-1 bg-bg" style={{ paddingTop: insets.top }}>
      {leading && LeadingIcon ? (
        <View className="h-[52px] flex-row items-center gap-xs px-lg">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={leading.label}
            className="-ml-[12px] h-12 w-12 items-center justify-center rounded-full active:bg-surface"
            onPress={leading.onPress}
          >
            <LeadingIcon size={24} strokeWidth={1.75} color={theme['text-primary']} />
          </Pressable>
          <ThemedText variant="title-2" accessibilityRole="header">
            {title}
          </ThemedText>
        </View>
      ) : (
        <View className="px-lg pb-md pt-sm">
          <ThemedText variant="title-1" accessibilityRole="header">
            {title}
          </ThemedText>
        </View>
      )}
      <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
        <View className="flex-1 gap-xl px-lg pb-xl pt-xs">{children}</View>
      </ScrollView>
    </View>
  );
}
