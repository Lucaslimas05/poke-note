import { screen, userEvent } from '@testing-library/react-native';
import * as SecureStore from 'expo-secure-store';
import { http, HttpResponse } from 'msw';
import { Appearance } from 'react-native';

import { getToken, signIn } from '@/store/session';
import { apiUrl } from '@/test/handlers';
import { FAKE_TOKEN, fakeUser } from '@/test/mocks/auth';
import { renderWithProviders } from '@/test/render';
import { server } from '@/test/server';

import { ProfileScreen } from './ProfileScreen';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }) }));

describe('ProfileScreen', () => {
  beforeEach(() => signIn(FAKE_TOKEN));

  it('mostra o nome e o e-mail do usuário', async () => {
    await renderWithProviders(<ProfileScreen />);

    expect(await screen.findByText(fakeUser.displayName)).toBeOnTheScreen();
    expect(screen.getByText(fakeUser.email)).toBeOnTheScreen();
  });

  it('quando os dados não carregam, permite tentar de novo', async () => {
    server.use(http.get(apiUrl('/me'), () => HttpResponse.error(), { once: true }));
    const user = userEvent.setup();
    await renderWithProviders(<ProfileScreen />);

    await user.press(await screen.findByRole('button', { name: 'Tentar novamente' }));

    expect(await screen.findByText(fakeUser.email)).toBeOnTheScreen();
  });

  it.each([
    ['Sobre', '/profile/about'],
    ['Política de privacidade', '/profile/privacy-policy'],
  ])('"%s" abre %s', async (name, href) => {
    const user = userEvent.setup();
    await renderWithProviders(<ProfileScreen />);

    await user.press(screen.getByRole('button', { name }));

    expect(mockPush).toHaveBeenCalledWith(href);
  });

  it('só sai da conta depois de confirmar', async () => {
    const user = userEvent.setup();
    await renderWithProviders(<ProfileScreen />);

    await user.press(screen.getByRole('button', { name: 'Sair' }));
    expect(screen.getByText('Sair da conta?')).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Cancelar' }));
    expect(screen.queryByText('Sair da conta?')).not.toBeOnTheScreen();
    expect(getToken()).toBe(FAKE_TOKEN);

    await user.press(screen.getByRole('button', { name: 'Sair' }));
    // O último "Sair" é o do diálogo; o primeiro é o item da lista.
    await user.press(screen.getAllByRole('button', { name: 'Sair' }).at(-1)!);
    expect(getToken()).toBeNull();
  });

  it('troca o tema na hora e guarda a escolha', async () => {
    const setColorScheme = jest.spyOn(Appearance, 'setColorScheme');
    const save = jest.spyOn(SecureStore, 'setItemAsync').mockResolvedValue();
    const user = userEvent.setup();
    await renderWithProviders(<ProfileScreen />);

    await user.press(screen.getByRole('radio', { name: 'Claro' }));

    expect(setColorScheme).toHaveBeenCalledWith('light');
    expect(save).toHaveBeenCalledWith('theme', 'light');
  });
});
