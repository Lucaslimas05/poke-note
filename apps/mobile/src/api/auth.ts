import { AuthResponse, PublicUser, type LoginInput, type RegisterInput } from '@pokenote/contracts';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { apiRequest } from '@/api/client';
import { signIn } from '@/store/session';

const ME_KEY = ['me'];

/** Login e cadastro devolvem a mesma sessão; ao gravá-la, o roteador troca para a área logada. */
function useAuthMutation<Input>(path: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (body: Input) => apiRequest(path, { method: 'POST', body, response: AuthResponse }),
    onSuccess: ({ token, user }) => {
      queryClient.setQueryData(ME_KEY, user);
      signIn(token);
    },
  });
}

export const useLogin = () => useAuthMutation<LoginInput>('/auth/login');

export const useRegister = () => useAuthMutation<RegisterInput>('/auth/register');

/** Usuário logado. Ao abrir o app, também valida o token salvo: com 401, a sessão é encerrada. */
export function useMe() {
  return useQuery({
    queryKey: ME_KEY,
    queryFn: () => apiRequest('/me', { response: PublicUser }),
  });
}
