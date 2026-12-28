import { ComingSoon } from '@/components/ComingSoon/ComingSoon';
import { ScrollScreen } from '@/components/ScrollScreen/ScrollScreen';

export function MatchesScreen() {
  return (
    <ScrollScreen title="Partidas">
      <ComingSoon message="Seu histórico de partidas vai aparecer aqui." />
    </ScrollScreen>
  );
}
