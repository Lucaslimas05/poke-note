# Alterações em relação ao documento do MVP

Mudanças decididas durante o desenvolvimento que ainda **não estão** no [documento do MVP](mvp.md). Enquanto estão aqui, **substituem** o que o documento diz: quando uma alteração e o documento divergem, vale a alteração.

## Fluxo

1. **Decidiu uma regra nova:** registrar aqui, com o que era, o que passa a ser e as regras, **antes de implementar**.
2. **Implementou:** atualizar o [modelo-de-dados.md](modelo-de-dados.md) e o [api-rotas.md](api-rotas.md), se for o caso.
3. **Incorporar ao documento:** aplicar a alteração no [mvp.md](mvp.md) e **remover daqui**. O histórico fica no git.

## Alterações pendentes

| #   | Alteração                                                | Afeta                                              | Status   |
| --- | -------------------------------------------------------- | -------------------------------------------------- | -------- |
| 1   | Token, variáveis e publicação com as ferramentas do Expo | `apps/mobile`, mvp.md (seções 2, 3.1, 5, 7, 8 e 9) | Decidida |
| 2   | Árvore de rotas e proteção por sessão no Expo Router     | `apps/mobile`, mvp.md (seções 2, 6.1 e 9)          | Decidida |

O que já foi feito destas duas alterações (app em Expo com development build, pastas nativas geradas, Metro, Expo Router, rotas tipadas, deep link) está no [mvp.md](mvp.md). Aqui fica só o que falta.

### 1. Token, variáveis e publicação com as ferramentas do Expo

**Era:** `react-native-config` para variáveis, `react-native-keychain` para o token e release assinado à mão com `bundleRelease`.

**Passa a ser:** `EXPO_PUBLIC_*`, `expo-secure-store` e EAS.

**Regras:**

- **Variáveis do app:** `EXPO_PUBLIC_API_URL`, lida via `process.env`, no lugar do `react-native-config`. Só valores públicos: nada de segredo em `EXPO_PUBLIC_*`, porque vão embutidos no bundle.
- **Token no app:** `expo-secure-store` no lugar do `react-native-keychain` (também criptografa com o Android Keystore). Logout e renovação pelo `x-renewed-token` gravam e apagam por ele. A lib já está instalada; falta o uso.
- **Build de release e publicação:** AAB gerado por `eas build --profile production` (ou `eas build --local`), com a keystore de upload gerenciada pelo EAS ou guardada fora do repositório. Envio à Google Play pelo EAS Submit ou manual; o Fastlane `supply` da fase 2 passa a ser opcional.

**Ao incorporar ao mvp.md:**

- Seção 2: decisões técnicas de token e variáveis.
- Seções 3.1 (RF04) e 5 (renovação do token): `expo-secure-store` no lugar de keychain.
- Seção 7: `eas build` no lugar de `./gradlew bundleRelease`.
- Seção 8: observação do item de CI (EAS Submit no lugar do Fastlane `supply`).
- Seção 9: dia 5 (`EXPO_PUBLIC_API_URL`; `expo-secure-store`) e dia 9 (`eas build` no lugar de assinatura manual e `bundleRelease`).

### 2. Árvore de rotas e proteção por sessão no Expo Router

**Era:** AuthStack, AppTabs e stacks internas do React Navigation, configurados em código.

**Passa a ser:** grupos de rotas do Expo Router, com a sessão decidindo qual grupo existe. Hoje só existem o layout raiz e uma tela inicial provisória.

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

- **Proteção por sessão:** o layout raiz usa `Stack.Protected` com a sessão como `guard`: sem token só existe `(auth)`, com token só existe `(app)`. Nada de redirecionar manualmente em cada tela. Logout, 401 e exclusão de conta só limpam a sessão; o roteador troca de grupo sozinho.
- **Botão central:** a aba `new-match` não tem tela; o `tabPress` dela é cancelado e faz `router.push('/match/new')`.
- **Arquivos de rota finos:** cada arquivo em `src/app/` só lê os parâmetros e renderiza a tela de `src/screens/`. A lógica fica nas telas, como antes.
- **Filtros pela URL:** navegação filtrada (T03 por deck e arquétipo, T10 por deck) passa os filtros como search params (`/matches?deckId=...&archetypeId=...`), lidos com `useLocalSearchParams` e validados com Zod antes de ir para a query.
- **T06 (seletor de arquétipo) não é rota:** continua componente de bottom sheet, porque devolve um valor para a tela que o abriu (T05 ou T09), e passar retorno entre rotas é frágil.

**Ao incorporar ao mvp.md:**

- Seção 2: arquivos de rota finos e filtros pela URL nas decisões técnicas.
- Seção 6.1: os nomes AuthStack e AppTabs viram os grupos `(auth)` e `(app)/(tabs)`; a hierarquia das telas não muda.
- Seção 9: dia 5 com os grupos de rotas e `Stack.Protected` no lugar de AuthStack + AppTabs.
