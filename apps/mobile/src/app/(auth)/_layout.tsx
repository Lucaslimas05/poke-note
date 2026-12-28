import { Stack } from 'expo-router';

export default function AuthLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      {/* Declarada primeiro para ser a tela inicial do grupo. */}
      <Stack.Screen name="login/index" />
      <Stack.Screen name="register/index" />
      <Stack.Screen name="privacy-policy/index" options={{ presentation: 'fullScreenModal' }} />
    </Stack>
  );
}
