@AGENTS.md

## Nomes de arquivos

- Componentes em PascalCase, com o mesmo nome do componente exportado: `src/components/ThemedText.tsx`.
- Rotas em `src/app/`: uma pasta por rota, em kebab-case, com a tela no `index.tsx` (`delete-account/index.tsx`, não `delete-account.tsx`). Vale também para rota dinâmica: `matches/[id]/index.tsx`. Os `_layout.tsx` mantêm o nome exigido pelo Expo Router.
- Hooks em camelCase, com o mesmo nome do hook exportado: `src/hooks/useTheme.ts`.

## Tema e estilos

- NativeWind v5 (RC, versões exatas fixadas junto com `react-native-css`, `tailwindcss` e `lightningcss`) com Tailwind 4: a configuração fica em `src/global.css`, não existe `tailwind.config.js`.
- Guia de design em `docs/ui`. Cores só em `src/constants/theme.ts`; `global.css` apenas as expõe como classes. Cor nova entra nos dois arquivos, com valor para o tema escuro e o claro.
- Só existem classes com tokens do guia: cor, fonte, tamanho de texto, raio e sombra padrão do Tailwind foram zerados e uma classe inexistente é ignorada sem erro.
- `text-primary` é a cor de ação (amarelo/vermelho). A cor de texto principal é `text-text-primary`.
- Texto sempre com `<ThemedText variant="...">`, que já traz fonte, tamanho e cor. Não usar `font-bold`/`font-medium`: cada peso é uma família.
- Não montar nome de classe dinamicamente (`bg-result-${x}`): usar um mapa com os nomes completos.
- Sombra só no tema claro: `shadow-card dark:shadow-none`.

## Telas, sessão e API

- Arquivo em `src/app/` só exporta a tela de `src/screens/<Nome>/<Nome>Screen.tsx`; a lógica fica na tela.
- Sessão em `src/store/session.ts`, única dona do token. O `_layout.tsx` raiz escolhe o grupo `(auth)` ou `(app)` por ela: para entrar ou sair, mudar a sessão (`signIn`/`signOut`), nunca navegar à mão.
- Toda chamada passa por `apiRequest` (`src/api/client.ts`), que envia o token, grava o renovado, encerra a sessão no 401 e lança `ApiError`. As telas usam os hooks do TanStack Query em `src/api/`, nunca `fetch`.
- Formulários: React Hook Form com `zodResolver` e o schema de `@pokenote/contracts`, campos com `<FormTextField>` e tela com `<FormScreen>`.
- Variável nova: `src/constants/env.ts` e `.env.example`. `EXPO_PUBLIC_*` é pública, nunca segredo.
- Ícones: `lucide-react-native`, com a cor vinda do `useTheme()`.
