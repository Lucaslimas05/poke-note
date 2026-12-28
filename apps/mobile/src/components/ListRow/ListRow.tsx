import { ChevronRight, ExternalLink, type LucideIcon } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import { ThemedText } from '@/components/ThemedText/ThemedText';
import { useTheme } from '@/hooks/useTheme';

const trailingIcons = { screen: ChevronRight, external: ExternalLink } as const;

type ListRowProps = {
  icon: LucideIcon;
  title: string;
  subtitle?: string;
  /** Para onde o item leva: outra tela ou fora do app. Sem valor, é uma ação. */
  opens?: keyof typeof trailingIcons;
  /** Linha que separa do item de cima. */
  divider?: boolean;
  onPress: () => void;
};

/** Item tocável de uma lista de opções, dentro de `<Section>`. */
export function ListRow({
  icon: Icon,
  title,
  subtitle,
  opens,
  divider = false,
  onPress,
}: ListRowProps) {
  const theme = useTheme();
  const TrailingIcon = opens && trailingIcons[opens];

  return (
    <Pressable
      accessibilityRole={opens === 'external' ? 'link' : 'button'}
      accessibilityLabel={subtitle ? `${title}, ${subtitle}` : title}
      className={`min-h-[54px] flex-row items-center gap-md px-lg py-md active:opacity-70 ${divider ? 'border-t border-border' : ''}`}
      onPress={onPress}
    >
      <Icon size={20} strokeWidth={1.75} color={theme['text-secondary']} />
      <View className="flex-1">
        <ThemedText variant="body-strong">{title}</ThemedText>
        {subtitle && <ThemedText variant="caption">{subtitle}</ThemedText>}
      </View>
      {TrailingIcon && (
        <TrailingIcon size={18} strokeWidth={1.75} color={theme['text-secondary']} />
      )}
    </Pressable>
  );
}
