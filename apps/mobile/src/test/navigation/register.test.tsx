import { QueryClientProvider } from '@tanstack/react-query';
import { userEvent } from '@testing-library/react-native';
import { renderRouter, screen } from 'expo-router/testing-library';
import type { PropsWithChildren } from 'react';

import { queryClient } from '@/api/queryClient';
import AuthLayout from '@/app/(auth)/_layout';
import LoginRoute from '@/app/(auth)/login';
import PrivacyPolicyRoute from '@/app/(auth)/privacy-policy';
import RegisterRoute from '@/app/(auth)/register';

const routes = {
  '(auth)/_layout': AuthLayout,
  '(auth)/login/index': LoginRoute,
  '(auth)/register/index': RegisterRoute,
  '(auth)/privacy-policy/index': PrivacyPolicyRoute,
};

function wrapper({ children }: PropsWithChildren) {
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}

describe('cadastro', () => {
  it('abre a política por cima e, ao fechar, mantém o que foi preenchido', async () => {
    const user = userEvent.setup();
    await renderRouter(routes, { initialUrl: '/login', wrapper });
    await user.press(screen.getByRole('link', { name: 'Criar conta' }));
    await user.type(screen.getByLabelText('Nome de exibição'), 'Ash');

    await user.press(screen.getByRole('link', { name: 'política de privacidade' }));
    expect(screen).toHavePathname('/privacy-policy');
    expect(screen.getByText('Dados que guardamos')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Fechar' }));
    expect(screen).toHavePathname('/register');
    expect(screen.getByLabelText('Nome de exibição')).toHaveDisplayValue('Ash');
    // Ler a política não a aceita.
    expect(screen.getByRole('checkbox')).not.toBeChecked();
  });
});
