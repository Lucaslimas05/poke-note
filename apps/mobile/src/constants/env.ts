// O Expo troca `process.env.EXPO_PUBLIC_*` pelo valor no build: precisa do nome completo, sem
// desestruturar nem montar a chave.
const apiUrl = process.env.EXPO_PUBLIC_API_URL;

if (!apiUrl) {
  throw new Error('Defina EXPO_PUBLIC_API_URL em apps/mobile/.env (modelo em .env.example)');
}

export const API_URL = apiUrl.replace(/\/+$/, '');

/** Vazia enquanto a política não estiver publicada. */
export const PRIVACY_POLICY_URL = process.env.EXPO_PUBLIC_PRIVACY_POLICY_URL || null;

/** Vazio enquanto não houver um e-mail público de contato. */
export const CONTACT_EMAIL = process.env.EXPO_PUBLIC_CONTACT_EMAIL || null;
