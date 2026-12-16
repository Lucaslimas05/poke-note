# Alterações em relação ao documento do MVP

Mudanças decididas durante o desenvolvimento que ainda **não estão** no [documento do MVP](mvp.md). Enquanto estão aqui, **substituem** o que o documento diz: quando uma alteração e o documento divergem, vale a alteração.

## Fluxo

1. **Decidiu uma regra nova:** registrar aqui, com o que era, o que passa a ser e as regras, **antes de implementar**.
2. **Implementou:** atualizar o [modelo-de-dados.md](modelo-de-dados.md) e o [api-rotas.md](api-rotas.md), se for o caso.
3. **Incorporar ao documento:** aplicar a alteração no [mvp.md](mvp.md) e **remover daqui**. O histórico fica no git.

## Alterações pendentes

| #   | Alteração                                              | Afeta                                                      | Status   |
| --- | ------------------------------------------------------ | ---------------------------------------------------------- | -------- |
| 1   | App em Expo com development build, não RN CLI          | `apps/mobile`, mvp.md (seções 2, 8 e 9), CLAUDE.md da raiz | Decidida |
| 2   | Navegação com Expo Router, não React Navigation direto | `apps/mobile`, mvp.md (seções 2, 6.1, 8 e 9)               | Decidida |

### 1. App em Expo com development build

**Era:** app em React Native CLI, com as pastas `android/` e `ios/` versionadas e editadas à mão, `react-native-config` para variáveis, `react-native-keychain` para o token e Metro configurado à mão para o monorepo.

**Passa a ser:** app em Expo (SDK mais recente na criação), rodando em **development build** (`expo-dev-client`), nunca no Expo Go. Motivo: aprender o ecossistema Expo (CNG, config plugins, EAS) e reduzir a manutenção nativa, sem perder acesso a libs nativas.

**Regras:**

- **CNG (pastas nativas geradas):** `android/` e `ios/` são geradas pelo `npx expo prebuild` a partir do `app.config.ts` e ficam no `.gitignore`. Nenhuma edição manual nelas: toda mudança nativa (permissões, scheme, Gradle) vira campo do `app.config.ts` ou config plugin.
- **Development build:** compilada com `npx expo run:android` (local) ou `eas build --profile development`. Mudou só JS, recarrega; adicionou ou removeu lib nativa ou config plugin, compila de novo.
- **Variáveis do app:** `EXPO_PUBLIC_API_URL`, lida via `process.env`, no lugar do `react-native-config`. Só valores públicos: nada de segredo em `EXPO_PUBLIC_*`, porque vão embutidos no bundle.
- **Token no app:** `expo-secure-store` no lugar do `react-native-keychain` (também criptografa com o Android Keystore). Logout e renovação pelo `x-renewed-token` gravam e apagam por ele.
- **Monorepo:** o Metro usa a detecção de monorepo do próprio Expo (`expo/metro-config`), sem `watchFolders` manual, salvo se faltar algo. Se os links simbólicos do pnpm derem problema, ativar `nodeLinker: hoisted` no `pnpm-workspace.yaml` (não no `.npmrc`). O `@pokenote/contracts` continua consumido como fonte TS.
- **Navegação:** Expo Router, ver alteração 2.
- **Build de release e publicação:** AAB gerado por `eas build --profile production` (ou `eas build --local`), com a keystore de upload gerenciada pelo EAS ou guardada fora do repositório. Envio à Google Play pelo EAS Submit ou manual; o Fastlane `supply` da fase 2 passa a ser opcional.
- **Sem mudança:** TypeScript, TanStack Query, React Hook Form, Zod, telas, regras de rede ruim e Maestro (fase 2).

**Ao incorporar ao mvp.md:**

- Seção 2: texto de abertura, linha de `apps/mobile` na tabela, pasta `android/` na estrutura (passa a ser gerada) e as decisões técnicas de gerenciador, Metro, token e variáveis.
- Seção 8: observação do item de CI (EAS Submit no lugar do Fastlane `supply`).
- Seção 9: dia 5 (`create-expo-app` + `expo-dev-client` no lugar do `init` do CLI; `EXPO_PUBLIC_API_URL`; `expo-secure-store`) e dia 9 (`eas build` no lugar de assinatura manual e `bundleRelease`).
- CLAUDE.md da raiz: descrição de `apps/mobile` na tabela do monorepo.

### 2. Navegação com Expo Router

**Era:** React Navigation configurado em código, na pasta `src/navigation/` (AuthStack, AppTabs e stacks internas).

**Passa a ser:** Expo Router, com rotas definidas por arquivos em `src/app/`. Ele usa o React Navigation por baixo, então os conceitos (stack, tabs, modal) são os mesmos. Motivo: aprendizado, junto com a alteração 1, e deep links prontos para a fase 4 (compartilhar lista por link).

**Regras:**

- **Árvore de rotas** (nomes em inglês, como os módulos da API):

  ```
  src/app/
  ├─ _layout.tsx                    providers (TanStack Query, tema) e Stack raiz com as rotas protegidas
  ├─ (auth)/                        sem sessão
  │  ├─ login/index.tsx             T01
  │  └─ register/index.tsx          T02
  └─ (app)/                         com sessão
     ├─ _layout.tsx                 Stack: abas + modais
     ├─ (tabs)/
     │  ├─ _layout.tsx              Tabs com 5 itens
     │  ├─ matches/index.tsx        T03
     │  ├─ matches/[id]/index.tsx   T04
     │  ├─ decks/index.tsx          T07
     │  ├─ decks/[id]/index.tsx     T08
     │  ├─ new-match/index.tsx      aba falsa do botão central: só abre o modal de registro
     │  ├─ stats/index.tsx          T10
     │  ├─ profile/index.tsx        T11
     │  ├─ profile/about/index.tsx  T12
     │  └─ profile/delete-account/index.tsx  T13
     ├─ match/new/index.tsx         T05 nova partida (modal de tela cheia)
     ├─ match/[id]/edit/index.tsx   T05 edição ou continuação
     ├─ deck/new/index.tsx          T09 novo deck (modal)
     └─ deck/[id]/edit/index.tsx    T09 edição
  ```

- **Uma pasta por rota:** a tela fica sempre no `index.tsx` da pasta (`delete-account/index.tsx`, não `delete-account.tsx`). A URL é a mesma.
- **Proteção por sessão:** o layout raiz usa `Stack.Protected` com a sessão como `guard`: sem token só existe `(auth)`, com token só existe `(app)`. Nada de redirecionar manualmente em cada tela. Logout, 401 e exclusão de conta só limpam a sessão; o roteador troca de grupo sozinho.
- **Botão central:** a aba `new-match` não tem tela; o `tabPress` dela é cancelado e faz `router.push('/match/new')`.
- **Arquivos de rota finos:** cada arquivo em `src/app/` só lê os parâmetros e renderiza a tela de `src/screens/`. A lógica fica nas telas, como antes; `src/navigation/` deixa de existir.
- **Filtros pela URL:** navegação filtrada (T03 por deck e arquétipo, T10 por deck) passa os filtros como search params (`/matches?deckId=...&archetypeId=...`), lidos com `useLocalSearchParams` e validados com Zod antes de ir para a query.
- **Rotas tipadas:** `experiments.typedRoutes` ligado no `app.config.ts`, para `href` e `router.push` darem erro de tipo em rota inexistente.
- **T06 (seletor de arquétipo) não é rota:** continua componente de bottom sheet, porque devolve um valor para a tela que o abriu (T05 ou T09), e passar retorno entre rotas é frágil.
- **Deep link:** `scheme` definido no `app.config.ts`, sem a palavra "Pokémon".

**Ao incorporar ao mvp.md:**

- Seção 2: Expo Router na linha de `apps/mobile` e, na estrutura de pastas, `src/app/` no lugar de `src/navigation/`.
- Seção 6.1: os nomes AuthStack e AppTabs viram os grupos `(auth)` e `(app)/(tabs)`; a hierarquia das telas não muda.
- Seção 8: deep link "no Expo Router" no item de compartilhar lista.
- Seção 9: dia 5 com Expo Router e `Stack.Protected` no lugar de React Navigation (AuthStack + AppTabs).
