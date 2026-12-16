import type { PropsWithChildren, ReactNode } from 'react';
import { KeyboardAvoidingView, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type FormScreenProps = PropsWithChildren<{
  /** Fica no fim da tela e rola junto quando falta espaço. */
  footer?: ReactNode;
}>;

/** Base das telas de formulário: rola e sobe com o teclado, respeitando as bordas do aparelho. */
export function FormScreen({ footer, children }: FormScreenProps) {
  const insets = useSafeAreaInsets();

  return (
    <KeyboardAvoidingView behavior="padding" className="flex-1 bg-bg">
      <ScrollView
        contentContainerStyle={{
          flexGrow: 1,
          paddingTop: insets.top,
          paddingBottom: insets.bottom,
        }}
        keyboardShouldPersistTaps="handled"
      >
        <View className="flex-1 justify-between gap-xl px-lg pb-xl pt-sm">
          <View>{children}</View>
          {footer}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
