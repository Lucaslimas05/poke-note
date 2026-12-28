import { View } from 'react-native';

import { ThemedText } from '@/components/ThemedText/ThemedText';

/** Conteúdo provisório das telas ainda não feitas. Sai junto com a última delas. */
export function ComingSoon({ message }: { message: string }) {
  return (
    <View className="flex-1 items-center justify-center gap-xs">
      <ThemedText variant="title-3">Em breve</ThemedText>
      <ThemedText color="secondary" className="text-center">
        {message}
      </ThemedText>
    </View>
  );
}
