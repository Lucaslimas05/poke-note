import * as SecureStore from 'expo-secure-store';
import { Appearance } from 'react-native';

import { applySavedTheme } from './theme';

describe('applySavedTheme', () => {
  const setColorScheme = jest.spyOn(Appearance, 'setColorScheme');
  const read = jest.spyOn(SecureStore, 'getItem');

  it('aplica o tema claro salvo', () => {
    read.mockReturnValue('light');
    applySavedTheme();
    expect(setColorScheme).toHaveBeenCalledWith('light');
  });

  it('sem escolha salva, usa o escuro', () => {
    read.mockReturnValue(null);
    applySavedTheme();
    expect(setColorScheme).toHaveBeenCalledWith('dark');
  });

  it('se a leitura falhar, usa o escuro', () => {
    jest.spyOn(console, 'warn').mockImplementation(() => {});
    read.mockImplementation(() => {
      throw new Error('ilegível');
    });
    applySavedTheme();
    expect(setColorScheme).toHaveBeenCalledWith('dark');
  });
});
