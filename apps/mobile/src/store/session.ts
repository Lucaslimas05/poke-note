import * as SecureStore from 'expo-secure-store';
import { useSyncExternalStore } from 'react';

import { queryClient } from '@/api/queryClient';

const TOKEN_KEY = 'session-token';

/** `undefined` = ainda lendo o aparelho; `null` = sem sessão. */
type Token = string | null | undefined;

// Fora do React porque o cliente HTTP também lê e altera a sessão.
let token: Token;
const listeners = new Set<() => void>();

function setToken(next: Token) {
  token = next;
  listeners.forEach((listener) => listener());
}

// Em fila: sem ela, uma gravação lenta poderia terminar depois do logout e devolver o token.
let pendingWrite: Promise<void> = Promise.resolve();

function persist(next: string | null) {
  pendingWrite = pendingWrite
    .then(() =>
      next === null
        ? SecureStore.deleteItemAsync(TOKEN_KEY)
        : SecureStore.setItemAsync(TOKEN_KEY, next),
    )
    // Sem gravar, a sessão vale só até fechar o app: melhor do que impedir a entrada.
    .catch((error) => console.warn('Falha ao gravar a sessão', error));
}

/** Lê o token salvo. Chamar uma vez, ao abrir o app. */
export async function restoreSession() {
  let saved: string | null = null;
  try {
    saved = await SecureStore.getItemAsync(TOKEN_KEY);
  } catch (error) {
    // Chave do aparelho perdida ou trocada: o token é ilegível, e o usuário entra de novo.
    console.warn('Falha ao ler a sessão', error);
  }
  if (token === undefined) setToken(saved);
}

export function getToken() {
  return token;
}

export function signIn(next: string) {
  setToken(next);
  persist(next);
}

/** Troca o token pelo renovado, se a sessão ainda for a da requisição que o trouxe. */
export function renewToken(used: string, renewed: string) {
  if (token === used) signIn(renewed);
}

/**
 * Encerra a sessão e apaga os dados em cache. Com `used`, só encerra se esse ainda for o token
 * atual: um 401 atrasado não derruba uma sessão nova.
 */
export function signOut(used?: string) {
  if (used !== undefined && token !== used) return;
  setToken(null);
  persist(null);
  queryClient.clear();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export type SessionStatus = 'loading' | 'signedOut' | 'signedIn';

function getStatus(): SessionStatus {
  if (token === undefined) return 'loading';
  return token === null ? 'signedOut' : 'signedIn';
}

export function useSessionStatus() {
  return useSyncExternalStore(subscribe, getStatus, getStatus);
}
