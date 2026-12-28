import { useRouter } from 'expo-router';

import { ComingSoon } from '@/components/ComingSoon/ComingSoon';
import { ScrollScreen } from '@/components/ScrollScreen/ScrollScreen';

export function NewMatchScreen() {
  const router = useRouter();

  return (
    <ScrollScreen
      title="Nova partida"
      leading={{ icon: 'close', label: 'Fechar', onPress: () => router.dismissTo('/matches') }}
    >
      <ComingSoon message="O registro de partidas vai ficar aqui." />
    </ScrollScreen>
  );
}
