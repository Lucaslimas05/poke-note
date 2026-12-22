import { View } from 'react-native';

import { useMe } from '@/api/auth';
import { Button } from '@/components/Button/Button';
import { ThemedText } from '@/components/ThemedText/ThemedText';
import { signOut } from '@/store/session';

/** Tela provisória da área logada: sai quando entrarem as abas. */
export function HomeScreen() {
  const { data: user } = useMe();

  return (
    <View className="flex-1 justify-center gap-xl bg-bg p-lg">
      <View className="items-center gap-sm">
        <ThemedText variant="title-1">{user ? `Olá, ${user.displayName}` : 'pokeNote'}</ThemedText>
        <ThemedText variant="caption">Suas partidas vão aparecer aqui.</ThemedText>
      </View>
      <Button label="Sair" variant="secondary" onPress={() => signOut()} />
    </View>
  );
}
