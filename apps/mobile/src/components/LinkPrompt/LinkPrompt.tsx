import { Pressable, View } from 'react-native';

import { ThemedText } from '@/components/ThemedText/ThemedText';

type LinkPromptProps = { text: string; action: string; onPress: () => void };

/** Pergunta curta com um link ao lado: "Não tem conta? Criar conta". */
export function LinkPrompt({ text, action, onPress }: LinkPromptProps) {
  return (
    <View className="flex-row items-center justify-center">
      <ThemedText color="secondary">{text}</ThemedText>
      <Pressable
        accessibilityRole="link"
        className="h-12 justify-center px-[6px] active:opacity-70"
        onPress={onPress}
      >
        <ThemedText variant="button" color="link">
          {action}
        </ThemedText>
      </Pressable>
    </View>
  );
}
