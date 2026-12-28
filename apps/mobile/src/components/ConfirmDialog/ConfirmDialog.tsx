import { Modal, View } from 'react-native';

import { Button } from '@/components/Button/Button';
import { ThemedText } from '@/components/ThemedText/ThemedText';

type ConfirmDialogProps = {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
};

/** Pede confirmação antes de uma ação destrutiva. O "voltar" do Android cancela. */
export function ConfirmDialog({
  visible,
  title,
  message,
  confirmLabel,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onCancel}
    >
      <View className="flex-1 items-center justify-center bg-overlay p-lg">
        <View
          accessibilityViewIsModal
          className="w-full max-w-[420px] gap-md rounded-lg border border-border bg-surface px-lg pb-lg pt-xl"
        >
          <ThemedText variant="title-2" accessibilityRole="header">
            {title}
          </ThemedText>
          <ThemedText color="secondary">{message}</ThemedText>
          <View className="flex-row gap-sm pt-xs">
            <View className="flex-1">
              <Button label="Cancelar" variant="secondary" onPress={onCancel} />
            </View>
            <View className="flex-1">
              <Button label={confirmLabel} variant="danger" onPress={onConfirm} />
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}
