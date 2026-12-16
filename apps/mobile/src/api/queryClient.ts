import { QueryClient } from '@tanstack/react-query';

import { ApiError } from '@/api/errors';

const MAX_RETRIES = 2;

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Só vale repetir quando a falha pode ser passageira: rede ou erro do servidor.
      retry: (failureCount, error) =>
        failureCount < MAX_RETRIES && error instanceof ApiError && error.isTransient,
    },
  },
});
