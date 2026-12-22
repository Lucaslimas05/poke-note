import { render, screen, userEvent } from '@testing-library/react-native';

import { Button } from './Button';

describe('Button', () => {
  it('mostra o button e chama onPress ao ser tocado', async () => {
    const onPress = jest.fn();
    const user = userEvent.setup();
    await render(<Button label="Entrar" onPress={onPress} />);

    const button = screen.getByRole('button', { name: 'Entrar' });
    expect(button).toBeEnabled();

    await user.press(button);

    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('no envio mostra o texto de carregamento e fica desabilitado e ocupado', async () => {
    const onPress = jest.fn();
    const user = userEvent.setup();
    await render(<Button label="Entrar" loadingLabel="Entrando…" loading onPress={onPress} />);

    const button = screen.getByRole('button', { name: 'Entrando…' });
    expect(button).toBeDisabled();
    expect(button).toBeBusy();
    expect(screen.queryByText('Entrar')).not.toBeOnTheScreen();

    await user.press(button);

    expect(onPress).not.toHaveBeenCalled();
  });

});
