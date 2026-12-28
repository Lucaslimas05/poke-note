@AGENTS.md

## Nomes de arquivos

- Componentes em PascalCase, cada um na sua pasta, com o mesmo nome do componente exportado: `src/components/ThemedText/ThemedText.tsx`, importado como `@/components/ThemedText/ThemedText`. O teste fica ao lado: `ThemedText.test.tsx`.
- `src/components/` só tem componentes reutilizados pelas telas. O que é montado uma vez só na raiz do app (providers como o `AppThemeProvider`) fica em `src/global/<Nome>/<Nome>.tsx`, com a mesma regra de pasta.
- Rotas em `src/app/`: uma pasta por rota, em kebab-case, com a tela no `index.tsx` (`delete-account/index.tsx`, não `delete-account.tsx`). Vale também para rota dinâmica: `matches/[id]/index.tsx`. Os `_layout.tsx` mantêm o nome exigido pelo Expo Router.
- Hooks em camelCase, com o mesmo nome do hook exportado: `src/hooks/useTheme.ts`.

## Testes

- Jest com o preset `jest-expo` e React Native Testing Library v14 (`pnpm test` ou `pnpm test:watch` dentro de `apps/mobile`). Config em `jest.config.js`.
- Na v14, `render`, `fireEvent` e `userEvent` são assíncronos: sempre `await` e teste `async`.
- Buscar como o usuário enxerga: `getByRole` com `name`, depois `getByLabelText` e `getByText`; `testID` só em último caso. Interações com `userEvent.setup()`, não `fireEvent`.
- Matchers da própria biblioteca (`toBeOnTheScreen`, `toBeDisabled`, `toBeBusy`...), sem `@testing-library/jest-native`.
- Testes de integração das telas (`LoginScreen.test.tsx` ao lado da tela) usam a API falsa do MSW, nunca mock de `fetch` ou dos hooks de `src/api/`. A estrutura fica em `src/test/`: `server.ts` (servidor do MSW, ligado em `setup.ts` para todos os testes), `handlers.ts` (caminho feliz de cada rota), `mocks/<tela>.ts` (dados e respostas de erro de cada tela, usados com `server.use(...)`) e `render.tsx` (`renderWithProviders`, com QueryClient novo por teste e safe area). Requisição sem handler falha o teste.
- O `jest.config.js` liga `EXPO_PUBLIC_USE_RN_FETCH` para o Expo não trocar o `fetch` do Node, que é o que o MSW intercepta. O MSW 3 só vem em ESM: ele e as dependências dele estão no `transformIgnorePatterns`.
- O roteador é mockado no próprio teste (`jest.mock('expo-router', ...)`), conferindo para onde a tela navega. A navegação de verdade (abas, pilhas, modais) é testada em `src/test/navigation/`, com `renderRouter`.
- Guia da biblioteca para agentes: `node_modules/@testing-library/react-native/docs/guides/llm-guidelines.md`.

## Tema e estilos

- NativeWind v5 (RC, versões exatas fixadas junto com `react-native-css`, `tailwindcss` e `lightningcss`) com Tailwind 4: a configuração fica em `src/global.css`, não existe `tailwind.config.js`.
- Guia de design em `docs/ui`. Cores só em `src/constants/theme.ts`; `global.css` apenas as expõe como classes. Cor nova entra nos dois arquivos, com valor para o tema escuro e o claro.
- Só existem classes com tokens do guia: cor, fonte, tamanho de texto, raio e sombra padrão do Tailwind foram zerados e uma classe inexistente é ignorada sem erro.
- `text-primary` é a cor de ação (amarelo/vermelho). A cor de texto principal é `text-text-primary`.
- Texto sempre com `<ThemedText variant="...">`, que já traz fonte, tamanho e cor. Não usar `font-bold`/`font-medium`: cada peso é uma família.
- Não montar nome de classe dinamicamente (`bg-result-${x}`): usar um mapa com os nomes completos.
- Sombra só no tema claro: `shadow-card dark:shadow-none`.

## Telas, sessão e API

- Arquivo em `src/app/` só exporta a tela de `src/screens/<Nome>/<Nome>Screen.tsx`; a lógica fica na tela. Exceção: tela usada por mais de uma rota recebe por props o que muda entre elas, e a rota as passa (ex.: `PrivacyPolicyScreen`).
- Componente usado só por uma tela fica em `src/screens/<Nome>/components/`; usado por mais de uma, em `src/components/`. Schema e tipos de formulário só da tela ficam em `src/screens/<Nome>/validations/` (ex.: `registerForm.ts`); o que a API também usa, em `@pokenote/contracts`. Na raiz da pasta da tela ficam só a tela e o teste.
- Sessão em `src/store/session.ts`, única dona do token. O `_layout.tsx` raiz escolhe o grupo `(auth)` ou `(app)` por ela: para entrar ou sair, mudar a sessão (`signIn`/`signOut`), nunca navegar à mão.
- Toda chamada passa por `apiRequest` (`src/api/client.ts`), que envia o token, grava o renovado, encerra a sessão no 401 e lança `ApiError`. As telas usam os hooks do TanStack Query em `src/api/`, nunca `fetch`.
- Telas que não são formulário usam `<ScrollScreen>`; listas de opções, `<Section>` com `<ListRow>`; ação destrutiva pede `<ConfirmDialog>`.
- Tema escolhido em `src/store/theme.ts`, salvo no aparelho. Os componentes leem o tema ativo por `useTheme()`, nunca do armazenamento.
- Rota nova: rodar `npx expo customize tsconfig.json` (ou `expo start`) para atualizar os tipos de rota antes do `typecheck`.
- Formulários: React Hook Form com `zodResolver` e o schema de `@pokenote/contracts`, campos com `<FormTextField>` e tela com `<FormScreen>`.
- Variável nova: `src/constants/env.ts` e `.env.example`. `EXPO_PUBLIC_*` é pública, nunca segredo.
- Ícones: `lucide-react-native`, com a cor vinda do `useTheme()`.
