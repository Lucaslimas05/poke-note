import { render, screen, userEvent } from '@testing-library/react-native';

import { LinkPrompt } from './LinkPrompt';

describe('LinkPrompt', () => {
  it('mostra a pergunta e o link de ação', async () => {
    await render(<LinkPrompt text="Não tem conta?" action="Criar conta" onPress={jest.fn()} />);

    expect(screen.getByText('Não tem conta?')).toBeOnTheScreen();
    expect(screen.getByRole('link', { name: 'Criar conta' })).toBeOnTheScreen();
  });

  it('chama onPress ao tocar no link', async () => {
    const onPress = jest.fn();
    const user = userEvent.setup();
    await render(<LinkPrompt text="Não tem conta?" action="Criar conta" onPress={onPress} />);

    await user.press(screen.getByRole('link', { name: 'Criar conta' }));

    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('não chama onPress ao tocar na pergunta', async () => {
    const onPress = jest.fn();
    const user = userEvent.setup();
    await render(<LinkPrompt text="Não tem conta?" action="Criar conta" onPress={onPress} />);

    await user.press(screen.getByText('Não tem conta?'));

    expect(onPress).not.toHaveBeenCalled();
  });
});
