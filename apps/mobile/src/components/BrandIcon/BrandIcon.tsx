import { View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';

import { useTheme } from '@/hooks/useTheme';

/** Ícone genérico do app (duas cartas), sem elementos de marcas de terceiros. */
export function BrandIcon() {
  const theme = useTheme();

  return (
    <View className="h-16 w-16 items-center justify-center rounded-lg border border-border bg-surface shadow-card dark:shadow-none">
      <View className="absolute right-[8px] top-[8px] h-[6px] w-[6px] rounded-full bg-highlight" />
      <Svg width={32} height={32} viewBox="0 0 32 32" fill="none" strokeWidth={1.75}>
        <Rect
          x={6}
          y={7}
          width={14}
          height={19}
          rx={2.5}
          stroke={theme['text-secondary']}
          transform="rotate(-8 6 7)"
        />
        <Rect
          x={12}
          y={6}
          width={14}
          height={19}
          rx={2.5}
          fill={theme.surface}
          stroke={theme.secondary}
        />
        <Path d="M16 13h6M16 17h4" stroke={theme['text-primary']} strokeLinecap="round" />
      </Svg>
    </View>
  );
}
