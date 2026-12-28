# Alterações em relação ao documento do MVP

Mudanças decididas durante o desenvolvimento que ainda **não estão** no [documento do MVP](mvp.md). Enquanto estão aqui, **substituem** o que o documento diz: quando uma alteração e o documento divergem, vale a alteração.

## Fluxo

1. **Decidiu uma regra nova:** registrar aqui, com o que era, o que passa a ser e as regras, **antes de implementar**.
2. **Implementou:** atualizar o [modelo-de-dados.md](modelo-de-dados.md) e o [api-rotas.md](api-rotas.md), se for o caso.
3. **Incorporar ao documento:** aplicar a alteração no [mvp.md](mvp.md) e **remover daqui**. O histórico fica no git.

## Alterações pendentes

| #   | Alteração                                     | Afeta                                   | Status   |
| --- | --------------------------------------------- | --------------------------------------- | -------- |
| 1   | Publicação com as ferramentas do Expo         | `apps/mobile`, mvp.md (seções 7, 8 e 9) | Decidida |
| 2   | Árvore de rotas da área logada no Expo Router | `apps/mobile`, mvp.md (seções 2 e 6.1)  | Em parte |

O que já foi feito destas duas alterações (app em Expo com development build, pastas nativas geradas, Metro, Expo Router, rotas tipadas, deep link, variáveis `EXPO_PUBLIC_*`, token no `expo-secure-store`, login, cadastro e proteção por sessão) está no [mvp.md](mvp.md). Aqui fica só o que falta.

### 1. Publicação com as ferramentas do Expo

**Era:** release assinado à mão com `bundleRelease`.

**Passa a ser:** EAS.

**Regras:**

- **Build de release e publicação:** AAB gerado por `eas build --profile production` (ou `eas build --local`), com a keystore de upload gerenciada pelo EAS ou guardada fora do repositório. Envio à Google Play pelo EAS Submit ou manual; o Fastlane `supply` da fase 2 passa a ser opcional.

**Ao incorporar ao mvp.md:**

- Seção 7: `eas build` no lugar de `./gradlew bundleRelease`.
- Seção 8: observação do item de CI (EAS Submit no lugar do Fastlane `supply`).
- Seção 9: dia 9 (`eas build` no lugar de assinatura manual e `bundleRelease`).

### 2. Árvore de rotas da área logada no Expo Router

**Era:** AppTabs e stacks internas do React Navigation, configurados em código.

**Passa a ser:** abas e modais como rotas do Expo Router dentro do grupo `(app)`. O grupo `(auth)`, a proteção por sessão, as abas e as telas do Perfil (menos a exclusão de conta) já existem. Partidas, Decks, Estatísticas e o registro de partida têm rota, com telas provisórias.

**Regras:**

- **Árvore de rotas** (nomes em inglês, como os módulos da API):

  ```
  src/app/
  ├─ _layout.tsx                    providers (TanStack Query, tema) e Stack raiz com as rotas protegidas
  ├─ (auth)/                        sem sessão
  │  ├─ login/index.tsx             T01
  │  ├─ register/index.tsx          T02
  │  └─ privacy-policy/index.tsx    política aberta no cadastro (modal)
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
     │  ├─ profile/_layout.tsx      Stack da aba
     │  ├─ profile/index.tsx        T11
     │  ├─ profile/about/index.tsx  T12
     │  ├─ profile/privacy-policy/index.tsx  política de privacidade
     │  └─ profile/delete-account/index.tsx  T13
     ├─ match/new/index.tsx         T05 nova partida (modal de tela cheia)
     ├─ match/[id]/edit/index.tsx   T05 edição ou continuação
     ├─ deck/new/index.tsx          T09 novo deck (modal)
     └─ deck/[id]/edit/index.tsx    T09 edição
  ```

- **Aba com mais de uma tela:** precisa de um `_layout.tsx` com Stack na pasta (como `profile`); sem ele, cada tela vira um item da barra. Vale para `matches` e `decks` quando os detalhes entrarem.
- **Entrada:** `(app)/index.tsx` só redireciona `/` para `/matches`.
- **Botão central:** a aba `new-match` não tem tela; o `tabPress` dela é cancelado e faz `router.push('/match/new')`.
- **Filtros pela URL:** navegação filtrada (T03 por deck e arquétipo, T10 por deck) passa os filtros como search params (`/matches?deckId=...&archetypeId=...`), lidos com `useLocalSearchParams` e validados com Zod antes de ir para a query.
- **T06 (seletor de arquétipo) não é rota:** continua componente de bottom sheet, porque devolve um valor para a tela que o abriu (T05 ou T09), e passar retorno entre rotas é frágil.

**Ao incorporar ao mvp.md:**

- Seção 2: filtros pela URL nas decisões técnicas.
- Seção 6.1: o nome AppTabs vira o grupo `(app)/(tabs)`; a hierarquia das telas não muda.
