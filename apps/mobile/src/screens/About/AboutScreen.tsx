import { useRouter } from 'expo-router';
import { FolderGit2, Mail } from 'lucide-react-native';
import { View } from 'react-native';

import { BrandIcon } from '@/components/BrandIcon/BrandIcon';
import { ListRow } from '@/components/ListRow/ListRow';
import { ScrollScreen } from '@/components/ScrollScreen/ScrollScreen';
import { Section } from '@/components/Section/Section';
import { ThemedText } from '@/components/ThemedText/ThemedText';
import { APP_NAME, APP_VERSION, REPOSITORY_URL } from '@/constants/app';
import { CONTACT_EMAIL } from '@/constants/env';
import { openLink } from '@/lib/openLink';

export function AboutScreen() {
  const router = useRouter();

  return (
    <ScrollScreen
      title="Sobre"
      leading={{
        icon: 'back',
        label: 'Voltar para o perfil',
        onPress: () => router.dismissTo('/profile'),
      }}
    >
      <View className="items-center gap-md rounded-lg border border-border bg-surface px-lg py-xl shadow-card dark:shadow-none">
        <BrandIcon />
        <View className="items-center">
          <ThemedText variant="title-1">{APP_NAME}</ThemedText>
          <ThemedText variant="caption">Versão {APP_VERSION}</ThemedText>
        </View>
        <ThemedText className="text-center">
          Diário de partidas para jogadores competitivos registrarem jogos em segundos e
          acompanharem sua taxa de vitória por matchup.
        </ThemedText>
      </View>

      <View className="gap-xs rounded-lg border border-border bg-surface-raised p-lg">
        <ThemedText variant="label">Aviso legal</ThemedText>
        <ThemedText variant="caption">
          App de fã não oficial. Não é afiliado, patrocinado nem aprovado por Nintendo, The Pokémon
          Company, Creatures ou GAME FREAK.
        </ThemedText>
      </View>

      <Section label="Links">
        <ListRow
          icon={FolderGit2}
          title="Repositório do projeto"
          subtitle={REPOSITORY_URL.replace('https://', '')}
          opens="external"
          onPress={() => openLink(REPOSITORY_URL)}
        />
        {CONTACT_EMAIL && (
          <ListRow
            icon={Mail}
            title="Contato"
            subtitle={CONTACT_EMAIL}
            opens="external"
            divider
            onPress={() => openLink(`mailto:${CONTACT_EMAIL}`)}
          />
        )}
      </Section>
    </ScrollScreen>
  );
}
