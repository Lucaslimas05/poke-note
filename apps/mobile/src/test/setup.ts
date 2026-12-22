import { signOut } from '@/store/session';

import { server } from './server';

// Request sem handler falha o teste: nada sai para a rede de verdade.
beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
afterEach(() => {
  server.resetHandlers();
  server.events.removeAllListeners();
  signOut();
});
afterAll(() => server.close());
