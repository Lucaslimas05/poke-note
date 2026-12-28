import { useRouter } from 'expo-router';
import { Info, LogOut, ShieldCheck } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';

import { ConfirmDialog } from '@/components/ConfirmDialog/ConfirmDialog';
import { ListRow } from '@/components/ListRow/ListRow';
import { ScrollScreen } from '@/components/ScrollScreen/ScrollScreen';
import { Section } from '@/components/Section/Section';
import { ThemedText } from '@/components/ThemedText/ThemedText';
import { APP_VERSION } from '@/constants/app';
import { signOut } from '@/store/session';

import { ThemeSection } from './components/ThemeSection';
import { UserCard } from './components/UserCard';

export function ProfileScreen() {
  const router = useRouter();
  const [confirmingSignOut, setConfirmingSignOut] = useState(false);

  return (
    <ScrollScreen title="Perfil">
      <UserCard />
      <ThemeSection />

      <Section label="Informações">
        <ListRow
          icon={Info}
          title="Sobre"
          opens="screen"
          onPress={() => router.push('/profile/about')}
        />
        <ListRow
          icon={ShieldCheck}
          title="Política de privacidade"
          opens="screen"
          divider
          onPress={() => router.push('/profile/privacy-policy')}
        />
      </Section>

      <Section label="Conta">
        <ListRow icon={LogOut} title="Sair" onPress={() => setConfirmingSignOut(true)} />
      </Section>

      <View className="mt-auto items-center">
        <ThemedText variant="caption">Versão {APP_VERSION}</ThemedText>
      </View>

      <ConfirmDialog
        visible={confirmingSignOut}
        title="Sair da conta?"
        message="Você precisará refazer o login para entrar novamente."
        confirmLabel="Sair"
        onConfirm={() => signOut()}
        onCancel={() => setConfirmingSignOut(false)}
      />
    </ScrollScreen>
  );
}
