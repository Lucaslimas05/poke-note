import { View } from 'react-native';

import { ThemedText } from '@/components/ThemedText';

/** Tela provisória: sai quando entrarem os grupos de rotas (auth) e (app). */
export default function HomeScreen() {
  return (
    <View className="flex-1 items-center justify-center gap-sm bg-bg p-lg">
      <ThemedText variant="title-1">pokeNote</ThemedText>
      <ThemedText variant="caption">Diário de partidas de TCG</ThemedText>
    </View>
  );
}
