import { Alert, Linking } from 'react-native';

/** Abre no navegador ou no app de e-mail, avisando quando o aparelho não tem como abrir. */
export async function openLink(url: string) {
  try {
    await Linking.openURL(url);
  } catch {
    Alert.alert('Não foi possível abrir', url.replace(/^mailto:/, ''));
  }
}
