import { setupServer } from 'msw/node';

import { handlers } from './handlers';

/** API falsa dos testes. Cada teste pode trocar respostas com `server.use(...)`. */
export const server = setupServer(...handlers);
