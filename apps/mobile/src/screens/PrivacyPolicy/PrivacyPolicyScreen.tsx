import { useRouter } from 'expo-router';
import { View } from 'react-native';

import { ScrollScreen } from '@/components/ScrollScreen/ScrollScreen';
import { ThemedText } from '@/components/ThemedText/ThemedText';
import { REPOSITORY_URL } from '@/constants/app';
import { CONTACT_EMAIL } from '@/constants/env';

const contact = CONTACT_EMAIL
  ? `Escreva para ${CONTACT_EMAIL}.`
  : `Fale com a gente pelo repositório do projeto: ${REPOSITORY_URL.replace('https://', '')}. Ele é público: não escreva dados pessoais nele.`;

/** O texto precisa bater com o que a API guarda e apaga: mudou lá, revisar aqui. */
const sections = [
  {
    title: 'Dados que guardamos',
    body: 'Seu nome de exibição e e-mail, sua senha (só em forma de hash, que não permite lê-la) e o que você registra: decks, listas, partidas, resultados e anotações.',
  },
  {
    title: 'Para que usamos',
    body: 'Para identificar sua conta, guardar seu histórico e calcular suas estatísticas. Não vendemos seus dados nem os usamos para publicidade.',
  },
  {
    title: 'No seu aparelho',
    body: 'O app guarda a sessão, para você não precisar entrar toda vez, e o tema escolhido. A sessão é apagada quando você sai da conta.',
  },
  {
    title: 'Por quanto tempo',
    body: 'Enquanto sua conta existir. Quando ela é excluída, o acesso é encerrado na hora e seus decks e partidas deixam de aparecer. Os registros ficam marcados como excluídos no banco de dados.',
  },
  { title: 'Contato', body: contact },
];

export function PrivacyPolicyScreen() {
  const router = useRouter();

  return (
    <ScrollScreen
      title="Política de privacidade"
      leading={{
        icon: 'back',
        label: 'Voltar para o perfil',
        onPress: () => router.dismissTo('/profile'),
      }}
    >
      {sections.map(({ title, body }) => (
        <View key={title} className="gap-xs">
          <ThemedText variant="title-3" accessibilityRole="header">
            {title}
          </ThemedText>
          <ThemedText selectable>{body}</ThemedText>
        </View>
      ))}
    </ScrollScreen>
  );
}
