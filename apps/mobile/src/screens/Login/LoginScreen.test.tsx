import { screen, userEvent, waitFor } from '@testing-library/react-native';
import { http, HttpResponse } from 'msw';

import { getToken } from '@/store/session';
import { apiUrl } from '@/test/handlers';
import { FAKE_TOKEN, makeAuthResponse } from '@/test/mocks/auth';
import { loginCredentials, loginHandlers } from '@/test/mocks/login';
import { renderWithProviders } from '@/test/render';
import { server } from '@/test/server';

import { LoginScreen } from './LoginScreen';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }) }));

async function fillAndSubmit(email = loginCredentials.email, password = loginCredentials.password) {
  const user = userEvent.setup();
  await user.type(screen.getByLabelText('E-mail'), email);
  await user.type(screen.getByLabelText('Senha'), password);
  await user.press(screen.getByRole('button', { name: 'Entrar' }));
}

describe('LoginScreen', () => {
  it('entra com e-mail e senha válidos e grava a sessão', async () => {
    let body: unknown;
    server.use(
      http.post(apiUrl('/auth/login'), async ({ request }) => {
        body = await request.json();
        return HttpResponse.json(makeAuthResponse());
      }),
    );
    await renderWithProviders(<LoginScreen />);

    await fillAndSubmit();

    await waitFor(() => expect(getToken()).toBe(FAKE_TOKEN));
    expect(body).toEqual(loginCredentials);
  });

  it('com e-mail inválido mostra o erro e não chama a API', async () => {
    const onRequest = jest.fn();
    server.events.on('request:start', onRequest);
    const user = userEvent.setup();
    await renderWithProviders(<LoginScreen />);

    await user.type(screen.getByLabelText('E-mail'), 'ash@');
    await user.press(screen.getByRole('button', { name: 'Entrar' }));

    expect(await screen.findByText('E-mail inválido')).toBeOnTheScreen();
    expect(onRequest).not.toHaveBeenCalled();
    expect(getToken()).toBeNull();
  });

  it('não valida a senha: uma senha curta vai para a API', async () => {
    let body: unknown;
    server.use(
      http.post(apiUrl('/auth/login'), async ({ request }) => {
        body = await request.json();
        return HttpResponse.json(makeAuthResponse());
      }),
    );
    await renderWithProviders(<LoginScreen />);

    await fillAndSubmit(loginCredentials.email, '123');

    await waitFor(() => expect(getToken()).toBe(FAKE_TOKEN));
    expect(body).toEqual({ email: loginCredentials.email, password: '123' });
  });

  it('com credenciais erradas mostra o erro da API e não entra', async () => {
    server.use(loginHandlers.invalidCredentials);
    await renderWithProviders(<LoginScreen />);

    await fillAndSubmit(loginCredentials.email, 'senha-errada');

    expect(await screen.findByText('E-mail ou senha inválidos')).toBeOnTheScreen();
    expect(getToken()).toBeNull();
  });

  it('sem conexão avisa o usuário', async () => {
    server.use(loginHandlers.networkError);
    await renderWithProviders(<LoginScreen />);

    await fillAndSubmit();

    expect(
      await screen.findByText('Sem conexão com o servidor. Tente novamente.'),
    ).toBeOnTheScreen();
  });

  it('durante o envio mostra o carregamento e bloqueia o botão', async () => {
    server.use(loginHandlers.pending);
    await renderWithProviders(<LoginScreen />);

    await fillAndSubmit();

    const button = await screen.findByRole('button', { name: 'Entrando…' });
    expect(button).toBeDisabled();
    expect(button).toBeBusy();
  });

  it('o link "Criar conta" abre o cadastro', async () => {
    const user = userEvent.setup();
    await renderWithProviders(<LoginScreen />);

    await user.press(screen.getByRole('link', { name: 'Criar conta' }));

    expect(mockPush).toHaveBeenCalledWith('/register');
  });
});
