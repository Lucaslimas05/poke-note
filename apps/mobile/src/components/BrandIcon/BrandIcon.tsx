import { Image, View } from 'react-native';

/** Ícone do app, o mesmo da tela de abertura. Decorativo: o nome do app vem sempre ao lado. */
export function BrandIcon() {
  return (
    <View className="h-22 w-22 items-center justify-center rounded-lg border border-border bg-surface shadow-card dark:shadow-none">
      <Image
        source={require('@/assets/images/icon-pokenote.png')}
        style={{ width: 100, height: 100 }}
        accessible={false}
      />
    </View>
  );
}
