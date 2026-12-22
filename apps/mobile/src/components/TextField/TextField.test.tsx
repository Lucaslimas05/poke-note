import { render, screen, userEvent } from '@testing-library/react-native';

import { TextField } from './TextField';

describe('TextField', () => {
  it('mostra o input e usa ele como nome acessível do campo', async () => {
    await render(<TextField label="E-mail" placeholder="voce@exemplo.com" />);

    expect(screen.getByText('E-mail')).toBeOnTheScreen();
    expect(screen.getByLabelText('E-mail')).toBeOnTheScreen();
    expect(screen.getByPlaceholderText('voce@exemplo.com')).toBeOnTheScreen();
  });

  it('repassa o texto digitado para onChangeText', async () => {
    const onChangeText = jest.fn();
    const user = userEvent.setup();
    await render(<TextField label="E-mail" onChangeText={onChangeText} />);

    await user.type(screen.getByLabelText('E-mail'), 'ash@exemplo.com');

    expect(onChangeText).toHaveBeenLastCalledWith('ash@exemplo.com');
  });

  it('chama onFocus e onBlur recebidos por props', async () => {
    const onFocus = jest.fn();
    const onBlur = jest.fn();
    const user = userEvent.setup();
    await render(<TextField label="Nome" onFocus={onFocus} onBlur={onBlur} />);

    await user.type(screen.getByLabelText('Nome'), 'Ash');

    expect(onFocus).toHaveBeenCalledTimes(1);
    expect(onBlur).toHaveBeenCalledTimes(1);
  });

  it('mostra a dica quando não há erro', async () => {
    await render(<TextField label="Senha" hint="Mínimo de 8 caracteres" />);

    expect(screen.getByText('Mínimo de 8 caracteres')).toBeOnTheScreen();
    expect(screen.getByLabelText('Senha')).toHaveProp(
      'accessibilityHint',
      'Mínimo de 8 caracteres',
    );
  });

  it('o erro substitui a dica', async () => {
    await render(
      <TextField label="Senha" hint="Mínimo de 8 caracteres" error="Senha muito curta" />,
    );

    expect(screen.getByText('Senha muito curta')).toBeOnTheScreen();
    expect(screen.queryByText('Mínimo de 8 caracteres')).not.toBeOnTheScreen();
    expect(screen.getByLabelText('Senha')).toHaveProp('accessibilityHint', 'Senha muito curta');
  });

  it('campo comum não esconde o texto nem tem botão de exibir', async () => {
    await render(<TextField label="E-mail" />);

    expect(screen.getByLabelText('E-mail')).toHaveProp('secureTextEntry', false);
    expect(screen.queryByRole('button')).not.toBeOnTheScreen();
  });

  it('campo de senha esconde o texto e alterna a exibição pelo botão', async () => {
    const user = userEvent.setup();
    await render(<TextField label="Senha" password />);

    const input = screen.getByLabelText('Senha');
    expect(input).toHaveProp('secureTextEntry', true);

    await user.press(screen.getByRole('button', { name: 'Mostrar senha' }));
    expect(screen.getByLabelText('Senha')).toHaveProp('secureTextEntry', false);

    await user.press(screen.getByRole('button', { name: 'Ocultar senha' }));
    expect(screen.getByLabelText('Senha')).toHaveProp('secureTextEntry', true);
  });
});
