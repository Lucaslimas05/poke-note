/** Falha de uma chamada à API. `status` 0 = a resposta não chegou (sem rede ou tempo esgotado). */
export class ApiError extends Error {
  constructor(
    readonly code: string,
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }

  get isTransient() {
    return this.status === 0 || this.status >= 500;
  }
}

export function getErrorMessage(error: unknown): string {
  return error instanceof ApiError ? error.message : 'Algo deu errado. Tente novamente.';
}
