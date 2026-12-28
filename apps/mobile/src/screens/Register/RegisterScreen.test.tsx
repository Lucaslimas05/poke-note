import { screen, userEvent, waitFor } from '@testing-library/react-native';
import { http, HttpResponse } from 'msw';

import { getToken } from '@/store/session';
import { apiUrl } from '@/test/handlers';
import { FAKE_TOKEN, makeAuthResponse } from '@/test/mocks/auth';
import { registerHandlers, registerInput } from '@/test/mocks/register';
import { renderWithProviders } from '@/test/render';
import { server } from '@/test/server';

import { RegisterScreen } from './RegisterScreen';

const mockDismissTo = jest.fn();
const mockPush = jest.fn();
jest.mock('expo-router', () => ({
  useRouter: () => ({ dismissTo: mockDismissTo, push: mockPush }),
}));

async function fillAndSubmit({
  confirmPassword = registerInput.password,
  accept = true,
  ...input
}: Partial<typeof registerInput> & { confirmPassword?: string; accept?: boolean } = {}) {
  const { displayName, email, password } = { ...registerInput, ...input };
  const user = userEvent.setup();
  await user.type(screen.getByLabelText('Nome de exibição'), displayName);
  await user.type(screen.getByLabelText('E-mail'), email);
  await user.type(screen.getByLabelText('Senha'), password);
  await user.type(screen.getByLabelText('Confirmar senha'), confirmPassword);
  if (accept) await user.press(screen.getByRole('checkbox'));
  await user.press(screen.getByRole('button', { name: 'Criar conta' }));
}

describe('RegisterScreen', () => {
  it('cria a conta e grava a sessão', async () => {
    let body: unknown;
    server.use(
      http.post(apiUrl('/auth/register'), async ({ request }) => {
        body = await request.json();
        return HttpResponse.json(makeAuthResponse(), { status: 201 });
      }),
    );
    await renderWithProviders(<RegisterScreen />);

    await fillAndSubmit();

    await waitFor(() => expect(getToken()).toBe(FAKE_TOKEN));
    expect(body).toEqual(registerInput);
  });

  it('com campos inválidos mostra os erros e não chama a API', async () => {
    const onRequest = jest.fn();
    server.events.on('request:start', onRequest);
    const user = userEvent.setup();
    await renderWithProviders(<RegisterScreen />);

    await user.type(screen.getByLabelText('Nome de exibição'), 'A');
    await user.type(screen.getByLabelText('E-mail'), 'ash@');
    await user.type(screen.getByLabelText('Senha'), '123');
    await user.press(screen.getByRole('button', { name: 'Criar conta' }));

    expect(await screen.findByText('Mínimo de 2 caracteres')).toBeOnTheScreen();
    expect(screen.getByText('E-mail inválido')).toBeOnTheScreen();
    expect(screen.getByText('Repita a senha')).toBeOnTheScreen();
    // O erro da senha toma o lugar da dica, que tem o mesmo texto.
    expect(screen.getByLabelText('Senha')).toHaveProp(
      'accessibilityHint',
      'Mínimo de 8 caracteres',
    );
    expect(onRequest).not.toHaveBeenCalled();
    expect(getToken()).toBeNull();
  });

  it('com senhas diferentes mostra o erro e não chama a API', async () => {
    const onRequest = jest.fn();
    server.events.on('request:start', onRequest);
    await renderWithProviders(<RegisterScreen />);

    // Sem o aceite: a comparação das senhas não pode esperar os outros campos ficarem válidos.
    await fillAndSubmit({ confirmPassword: 'outra-senha', accept: false });

    expect(await screen.findByText('As senhas não são iguais')).toBeOnTheScreen();
    expect(onRequest).not.toHaveBeenCalled();
  });

  it('corrigir a primeira senha tira o erro da confirmação', async () => {
    const user = userEvent.setup();
    await renderWithProviders(<RegisterScreen />);
    await user.type(screen.getByLabelText('Senha'), 'pikachu12');
    await user.type(screen.getByLabelText('Confirmar senha'), 'pikachu123');
    expect(await screen.findByText('As senhas não são iguais')).toBeOnTheScreen();

    await user.type(screen.getByLabelText('Senha'), '3');

    await waitFor(() =>
      expect(screen.queryByText('As senhas não são iguais')).not.toBeOnTheScreen(),
    );
  });

  it('sem aceitar a política mostra o erro e não chama a API', async () => {
    const onRequest = jest.fn();
    server.events.on('request:start', onRequest);
    const user = userEvent.setup();
    await renderWithProviders(<RegisterScreen />);

    await fillAndSubmit({ accept: false });

    const message = 'Aceite a política de privacidade para criar a conta';
    expect(await screen.findByText(message)).toBeOnTheScreen();
    expect(onRequest).not.toHaveBeenCalled();

    await user.press(screen.getByRole('checkbox'));
    await waitFor(() => expect(screen.queryByText(message)).not.toBeOnTheScreen());
  });

  it('com e-mail já cadastrado mostra o erro no campo, sem o aviso geral', async () => {
    server.use(registerHandlers.emailTaken);
    await renderWithProviders(<RegisterScreen />);

    await fillAndSubmit();

    expect(await screen.findByText('Este e-mail já está em uso')).toBeOnTheScreen();
    expect(screen.queryByText('E-mail já cadastrado')).not.toBeOnTheScreen();
    expect(getToken()).toBeNull();
  });

  it('com erro no servidor mostra o aviso geral', async () => {
    server.use(registerHandlers.serverError);
    await renderWithProviders(<RegisterScreen />);

    await fillAndSubmit();

    expect(await screen.findByText('Erro interno. Tente novamente.')).toBeOnTheScreen();
    expect(getToken()).toBeNull();
  });

  it('volta para o login pelo botão de voltar e pelo link "Entrar"', async () => {
    const user = userEvent.setup();
    await renderWithProviders(<RegisterScreen />);

    await user.press(screen.getByRole('button', { name: 'Voltar para o login' }));
    await user.press(screen.getByRole('link', { name: 'Entrar' }));

    expect(mockDismissTo).toHaveBeenCalledTimes(2);
    expect(mockDismissTo).toHaveBeenCalledWith('/login');
  });
});
