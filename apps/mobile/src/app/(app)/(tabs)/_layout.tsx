import { Tabs, useRouter } from 'expo-router';
import { ChartColumn, Layers, Plus, Swords, User, type LucideIcon } from 'lucide-react-native';
import { Pressable, View, type ColorValue } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/hooks/useTheme';

const BAR_HEIGHT = 62;

const tabIcon = (Icon: LucideIcon) =>
  function TabIcon({ color }: { color: ColorValue }) {
    return <Icon size={24} strokeWidth={1.75} color={color} />;
  };

const icons = {
  matches: tabIcon(Swords),
  decks: tabIcon(Layers),
  stats: tabIcon(ChartColumn),
  profile: tabIcon(User),
};

export default function TabsLayout() {
  const router = useRouter();
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: theme['tab-active'],
        tabBarInactiveTintColor: theme['text-secondary'],
        tabBarLabelStyle: { fontFamily: 'Inter_500Medium', fontSize: 11, lineHeight: 14 },
        tabBarStyle: {
          height: BAR_HEIGHT + insets.bottom,
          paddingTop: 4,
          backgroundColor: theme.surface,
          borderTopColor: theme.border,
        },
      }}
    >
      <Tabs.Screen
        name="matches/index"
        options={{ title: 'Partidas', tabBarIcon: icons.matches }}
      />
      <Tabs.Screen name="decks/index" options={{ title: 'Decks', tabBarIcon: icons.decks }} />
      <Tabs.Screen
        name="new-match/index"
        options={{
          title: 'Registrar partida',
          tabBarButton: ({ onPress }) => (
            <View className="flex-1 items-center">
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Registrar partida"
                className="-mt-[14px] h-14 w-14 items-center justify-center rounded-full bg-primary active:bg-primary-pressed"
                onPress={onPress}
              >
                <Plus size={24} strokeWidth={2} color={theme['on-primary']} />
              </Pressable>
            </View>
          ),
        }}
        listeners={{
          tabPress: (event) => {
            event.preventDefault();
            router.push('/match/new');
          },
        }}
      />
      <Tabs.Screen
        name="stats/index"
        options={{ title: 'Estatísticas', tabBarIcon: icons.stats }}
      />
      <Tabs.Screen name="profile" options={{ title: 'Perfil', tabBarIcon: icons.profile }} />
    </Tabs>
  );
}
