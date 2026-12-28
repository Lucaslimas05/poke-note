// O Expo troca `process.env.EXPO_PUBLIC_*` pelo valor no build: precisa do nome completo, sem
// desestruturar nem montar a chave.
const apiUrl = process.env.EXPO_PUBLIC_API_URL;

if (!apiUrl) {
  throw new Error('Defina EXPO_PUBLIC_API_URL em apps/mobile/.env (modelo em .env.example)');
}

export const API_URL = apiUrl.replace(/\/+$/, '');

/** Vazio enquanto não houver um e-mail público de contato. */
export const CONTACT_EMAIL = process.env.EXPO_PUBLIC_CONTACT_EMAIL || null;
