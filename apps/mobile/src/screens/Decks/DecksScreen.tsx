import { ComingSoon } from '@/components/ComingSoon/ComingSoon';
import { ScrollScreen } from '@/components/ScrollScreen/ScrollScreen';

export function DecksScreen() {
  return (
    <ScrollScreen title="Decks">
      <ComingSoon message="Seus decks vão aparecer aqui." />
    </ScrollScreen>
  );
}
