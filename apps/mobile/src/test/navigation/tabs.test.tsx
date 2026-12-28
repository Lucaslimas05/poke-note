import { QueryClientProvider } from '@tanstack/react-query';
import { userEvent } from '@testing-library/react-native';
import { renderRouter, screen } from 'expo-router/testing-library';
import type { PropsWithChildren } from 'react';

import { queryClient } from '@/api/queryClient';
import AppLayout from '@/app/(app)/_layout';
import TabsLayout from '@/app/(app)/(tabs)/_layout';
import DecksRoute from '@/app/(app)/(tabs)/decks';
import MatchesRoute from '@/app/(app)/(tabs)/matches';
import NewMatchTab from '@/app/(app)/(tabs)/new-match';
import ProfileLayout from '@/app/(app)/(tabs)/profile/_layout';
import ProfileRoute from '@/app/(app)/(tabs)/profile';
import AboutRoute from '@/app/(app)/(tabs)/profile/about';
import PrivacyPolicyRoute from '@/app/(app)/(tabs)/profile/privacy-policy';
import StatsRoute from '@/app/(app)/(tabs)/stats';
import AppIndex from '@/app/(app)';
import NewMatchRoute from '@/app/(app)/match/new';

const routes = {
  '(app)/_layout': AppLayout,
  '(app)/index': AppIndex,
  '(app)/(tabs)/_layout': TabsLayout,
  '(app)/(tabs)/matches/index': MatchesRoute,
  '(app)/(tabs)/decks/index': DecksRoute,
  '(app)/(tabs)/new-match/index': NewMatchTab,
  '(app)/(tabs)/stats/index': StatsRoute,
  '(app)/(tabs)/profile/_layout': ProfileLayout,
  '(app)/(tabs)/profile/index': ProfileRoute,
  '(app)/(tabs)/profile/about/index': AboutRoute,
  '(app)/(tabs)/profile/privacy-policy/index': PrivacyPolicyRoute,
  '(app)/match/new/index': NewMatchRoute,
};

function wrapper({ children }: PropsWithChildren) {
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}

describe('menu da área logada', () => {
  it('abre em Partidas e troca de aba', async () => {
    const user = userEvent.setup();
    await renderRouter(routes, { initialUrl: '/', wrapper });
    expect(screen).toHavePathname('/matches');

    for (const [name, path] of [
      [/^Decks/, '/decks'],
      [/^Estatísticas/, '/stats'],
      [/^Perfil/, '/profile'],
      [/^Partidas/, '/matches'],
    ] as const) {
      await user.press(screen.getByRole('button', { name }));
      expect(screen).toHavePathname(path);
    }
  });

  it('o botão central abre o registro por cima, e fechar volta para Partidas', async () => {
    const user = userEvent.setup();
    await renderRouter(routes, { initialUrl: '/matches', wrapper });

    await user.press(screen.getByRole('button', { name: 'Registrar partida' }));
    expect(screen).toHavePathname('/match/new');

    await user.press(screen.getByRole('button', { name: 'Fechar' }));
    expect(screen).toHavePathname('/matches');
  });

  it.each([
    ['Sobre', '/profile/about'],
    ['Política de privacidade', '/profile/privacy-policy'],
  ])('vai do perfil para "%s" e volta', async (name, path) => {
    const user = userEvent.setup();
    await renderRouter(routes, { initialUrl: '/profile', wrapper });

    await user.press(screen.getByRole('button', { name }));
    expect(screen).toHavePathname(path);

    await user.press(screen.getByRole('button', { name: 'Voltar para o perfil' }));
    expect(screen).toHavePathname('/profile');
  });
});
