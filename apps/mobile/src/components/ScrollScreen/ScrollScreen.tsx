import { ArrowLeft, X } from 'lucide-react-native';
import type { PropsWithChildren } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/ThemedText/ThemedText';
import { useTheme } from '@/hooks/useTheme';

const leadingIcons = { back: ArrowLeft, close: X } as const;

export type ScrollScreenProps = PropsWithChildren<{
  title: string;
  leading?: { icon: keyof typeof leadingIcons; label: string; onPress: () => void };
}>;

/** Base das telas que não são formulário: cabeçalho fixo com o título e conteúdo que rola. */
export function ScrollScreen({ title, leading, children }: ScrollScreenProps) {
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  // Só os modais têm "fechar", e só eles vão até o fim da tela: nas abas, a barra ocupa essa borda.
  const bottomInset = leading?.icon === 'close' ? insets.bottom : 0;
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
      <ScrollView contentContainerStyle={{ flexGrow: 1, paddingBottom: bottomInset }}>
        <View className="flex-1 gap-xl px-lg pb-xl pt-xs">{children}</View>
      </ScrollView>
    </View>
  );
}
