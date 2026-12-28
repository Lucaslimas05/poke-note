import { Stack } from 'expo-router';

export default function AppLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      {/* Declarada primeiro para ser a tela inicial depois do login. */}
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="match/new/index" options={{ presentation: 'fullScreenModal' }} />
    </Stack>
  );
}
