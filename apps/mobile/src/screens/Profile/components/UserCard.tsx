import { View } from 'react-native';

import { useMe } from '@/api/auth';
import { getErrorMessage } from '@/api/errors';
import { Button } from '@/components/Button/Button';
import { ErrorBanner } from '@/components/ErrorBanner/ErrorBanner';
import { ThemedText } from '@/components/ThemedText/ThemedText';

export function UserCard() {
  const { data: user, error, refetch, isFetching } = useMe();

  if (!user && error) {
    return (
      <View className="gap-sm">
        <ErrorBanner message={getErrorMessage(error)} />
        <Button
          label="Tentar novamente"
          variant="secondary"
          loading={isFetching}
          onPress={() => refetch()}
        />
      </View>
    );
  }

  if (!user) {
    return (
      <View
        accessible
        accessibilityLabel="Carregando seus dados"
        className="h-[86px] rounded-lg bg-skeleton-base"
      />
    );
  }

  return (
    <View className="flex-row items-center gap-md rounded-lg border border-border bg-surface p-lg shadow-card dark:shadow-none">
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        className="h-[52px] w-[52px] items-center justify-center rounded-full border border-border bg-surface-raised"
      >
        <ThemedText variant="title-2">{user.displayName.slice(0, 2).toUpperCase()}</ThemedText>
      </View>
      <View className="flex-1">
        <ThemedText variant="body-strong">{user.displayName}</ThemedText>
        <ThemedText variant="caption" numberOfLines={1}>
          {user.email}
        </ThemedText>
      </View>
    </View>
  );
}
