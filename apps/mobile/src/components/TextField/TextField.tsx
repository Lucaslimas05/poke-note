import { Eye, EyeOff } from 'lucide-react-native';
import { useState, type ComponentProps } from 'react';
import { Pressable, TextInput, View, type TextInputProps } from 'react-native';

import { ThemedText } from '@/components/ThemedText/ThemedText';
import { useTheme } from '@/hooks/useTheme';

export type TextFieldProps = Omit<TextInputProps, 'secureTextEntry' | 'className'> & {
  label: string;
  error?: string;
  /** Dica sob o campo; dá lugar ao erro. */
  hint?: string;
  /** Campo de senha: esconde o texto e mostra o botão de exibir. */
  password?: boolean;
  ref?: ComponentProps<typeof TextInput>['ref'];
};

export function TextField({
  label,
  error,
  hint,
  password = false,
  onFocus,
  onBlur,
  ...rest
}: TextFieldProps) {
  const theme = useTheme();
  const [focused, setFocused] = useState(false);
  const [visible, setVisible] = useState(false);

  const borderColor = error ? 'border-result-loss' : focused ? 'border-secondary' : 'border-border';
  // A borda de foco tem 1 px a mais; o padding menor evita que o texto se mova.
  const focusBox = focused ? 'border-2 px-[11px]' : 'border px-[12px]';
  const ToggleIcon = visible ? EyeOff : Eye;

  return (
    <View className="gap-sm">
      <ThemedText variant="caption">{label}</ThemedText>
      <View
        className={`h-12 flex-row items-center rounded-md bg-surface-raised ${borderColor} ${focusBox}`}
      >
        <TextInput
          {...rest}
          accessibilityLabel={label}
          accessibilityHint={error ?? hint}
          className="h-full flex-1 p-0 font-body text-[15px] text-text-primary"
          placeholderTextColor={theme['text-muted']}
          secureTextEntry={password && !visible}
          onFocus={(event) => {
            setFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            onBlur?.(event);
          }}
        />
        {password && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={visible ? 'Ocultar senha' : 'Mostrar senha'}
            className="-mr-[11px] h-full w-12 items-center justify-center"
            onPress={() => setVisible((current) => !current)}
          >
            <ToggleIcon size={20} strokeWidth={1.75} color={theme['text-secondary']} />
          </Pressable>
        )}
      </View>
      {error ? (
        <ThemedText variant="caption" color="danger" accessibilityLiveRegion="polite">
          {error}
        </ThemedText>
      ) : (
        hint && <ThemedText variant="caption">{hint}</ThemedText>
      )}
    </View>
  );
}
