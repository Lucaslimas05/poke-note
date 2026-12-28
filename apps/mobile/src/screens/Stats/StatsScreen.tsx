import { ComingSoon } from '@/components/ComingSoon/ComingSoon';
import { ScrollScreen } from '@/components/ScrollScreen/ScrollScreen';

export function StatsScreen() {
  return (
    <ScrollScreen title="Estatísticas">
      <ComingSoon message="Suas taxas de vitória vão aparecer aqui." />
    </ScrollScreen>
  );
}
