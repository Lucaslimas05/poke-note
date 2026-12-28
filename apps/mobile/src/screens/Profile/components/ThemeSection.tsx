import { Palette } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import { Section } from '@/components/Section/Section';
import { ThemedText } from '@/components/ThemedText/ThemedText';
import { useColorScheme } from '@/hooks/useColorScheme';
import { useTheme } from '@/hooks/useTheme';
import { canChooseTheme, chooseTheme, type ThemeName } from '@/store/theme';

const options: { value: ThemeName; label: string; description: string }[] = [
  { value: 'dark', label: 'Escuro', description: 'Arena noturna' },
  { value: 'light', label: 'Claro', description: 'Fichário de colecionador' },
];

export function ThemeSection() {
  const theme = useTheme();
  const current: ThemeName = useColorScheme() === 'light' ? 'light' : 'dark';

  if (!canChooseTheme) return null;

  return (
    <Section label="Aparência">
      <View className="flex-row items-center gap-md px-lg py-md">
        <Palette size={20} strokeWidth={1.75} color={theme['text-secondary']} />
        <View className="flex-1">
          <ThemedText variant="body-strong">Tema</ThemedText>
        </View>
        <View
          accessibilityRole="radiogroup"
          accessibilityLabel="Escolher tema"
          className="flex-row rounded-md border border-border bg-surface-raised p-[3px]"
        >
          {options.map(({ value, label }) => {
            const selected = value === current;
            return (
              <Pressable
                key={value}
                accessibilityRole="radio"
                accessibilityState={{ checked: selected }}
                accessibilityLabel={label}
                className={`h-9 justify-center rounded-sm px-md ${selected ? 'bg-secondary' : ''}`}
                hitSlop={{ top: 6, bottom: 6 }}
                onPress={() => chooseTheme(value)}
              >
                <ThemedText variant="caption" color={selected ? 'on-secondary' : 'secondary'}>
                  {label}
                </ThemedText>
              </Pressable>
            );
          })}
        </View>
      </View>
    </Section>
  );
}
