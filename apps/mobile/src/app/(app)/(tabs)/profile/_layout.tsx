import { Stack } from 'expo-router';

/** Sem esta pilha, cada tela da pasta viraria um item da barra de abas. */
export default function ProfileLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
