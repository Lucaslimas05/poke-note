export const ErrorCode = {
  VALIDATION_ERROR: 400,
  INVALID_CREDENTIALS: 401,
  UNAUTHORIZED: 401,
  NOT_FOUND: 404,
  EMAIL_TAKEN: 409,
  INTERNAL: 500,
} as const;

export type ErrorCode = keyof typeof ErrorCode;

/** Formato único de erro da API: { code, message, details? }. */
export type ErrorBody = {
  code: ErrorCode;
  message: string;
  details?: unknown;
};

/** Erro de negócio lançado pelos módulos; o error-handler converte em ErrorBody. */
export class AppError extends Error {
  readonly code: ErrorCode;
  readonly statusCode: number;
  readonly details?: unknown;

  constructor(code: ErrorCode, message: string, details?: unknown) {
    super(message);
    this.name = 'AppError';
    this.code = code;
    this.statusCode = ErrorCode[code];
    this.details = details;
  }
}
