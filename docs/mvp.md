# MVP — Diário de Partidas Pokémon TCG

Nov 27, 2026 · @Lucas

> Atualizado em 2 dez 2026: registro da partida jogo a jogo, estatísticas em três rotas e estatísticas por partida ou por jogo. Mudanças decididas depois disso e ainda não incorporadas ficam em [alteracoes-mvp.md](alteracoes-mvp.md).

## 1. Visão geral

O MVP é um diário de partidas para jogadores competitivos de Pokémon TCG: registrar cada partida em poucos segundos e ver a taxa de vitória por matchup. Meta: app funcional, API no ar e teste fechado da Play Store iniciado em 10 dias úteis.

**Problema.** Jogadores que se preparam para League Cup e Regional anotam resultados em planilha ou de cabeça, e não sabem com números próprios quanto ganham contra cada arquétipo.

**Público.** Jogadores de Standard que frequentam liga local, League Challenge, League Cup e Regional, e que testam no TCG Live ou no físico.

**Princípios do MVP**

- Registrar uma partida MD1 em até 3 toques depois de escolher o oponente; uma MD3 em até 15 segundos.
- Só o núcleo: conta, decks, partidas e estatísticas. Nada de dados de cartas, imagens ou construtor de deck.
- App online: toda leitura e escrita passa pela API. Rede ruim é tratada com novas tentativas automáticas, não com banco local.
- Estatísticas sempre mostram o n (partidas ou jogos, conforme a contagem). Sem n, a porcentagem engana.
- Na fase 1, só testes unitários da API (serviços com Prisma falso, sem banco), com Jest. Os demais testes entram na fase 2.
- Nome e ícone do app sem "Pokémon", sem logos e sem imagens oficiais. Aviso de não afiliação na tela Sobre e na loja.

**Glossário**

- **Arquétipo:** o tipo de deck, identificado pelo atacante principal (ex.: "Dragapult ex").
- **Partida (série):** o confronto contra um oponente numa rodada. Pode ser MD1 ou MD3.
- **Jogo:** cada game dentro da série.
- **Contexto:** onde a partida aconteceu (treino, liga local, League Challenge, League Cup, Regional).

## 2. Stack e estrutura do monorepo

Um repositório com três pacotes: a API em Node, o app em Expo e um pacote de contratos Zod usado pelos dois. A API é um monolito organizado por módulos.

| Parte | Tecnologias | Responsabilidade |
| --- | --- | --- |
| `apps/api` | Node, TypeScript, Fastify, Prisma, PostgreSQL | Autenticação, regras de negócio, persistência e cálculo das estatísticas |
| `apps/mobile` | Expo (development build), TypeScript, Expo Router, NativeWind, TanStack Query, React Hook Form, Zod | Telas, formulários, cache e sincronização com a API |
| `packages/contracts` | Zod, TypeScript | Schemas de entrada e saída da API, enums e tipos compartilhados |

**Estrutura de pastas sugerida**

```
/
├─ apps/
│  ├─ api/
│  │  ├─ prisma/            schema.prisma, migrations/, seed.ts
│  │  └─ src/
│  │     ├─ modules/
│  │     │  ├─ auth/        routes.ts, service.ts
│  │     │  ├─ users/
│  │     │  ├─ archetypes/
│  │     │  ├─ decks/
│  │     │  ├─ matches/
│  │     │  └─ stats/
│  │     ├─ plugins/         prisma, auth (verificação do JWT), error-handler
│  │     ├─ env.ts           variáveis de ambiente validadas com Zod
│  │     └─ server.ts
│  └─ mobile/
│     ├─ app.json            config do Expo; android/ e ios/ são geradas e ficam fora do git
│     └─ src/
│        ├─ app/             rotas do Expo Router: uma pasta por rota, com index.tsx
│        ├─ api/             cliente HTTP, renovação de token, hooks do TanStack Query
│        ├─ screens/         uma pasta por tela, com components/ e validations/ só dela
│        ├─ components/      componentes reutilizáveis
│        ├─ constants/       paletas dos temas claro e escuro
│        ├─ hooks/           hooks compartilhados
│        ├─ store/           sessão, tema e última configuração de partida
│        └─ global.css       tokens do guia de design como classes do NativeWind
├─ packages/
│  └─ contracts/
│     └─ src/                enums.ts, auth.ts, deck.ts, match.ts, stats.ts, index.ts
├─ pnpm-workspace.yaml
└─ tsconfig.base.json
```

**Decisões técnicas**

- **Gerenciador:** pnpm workspaces. Se o Metro tiver problema com links simbólicos, usar `nodeLinker: hoisted` no `pnpm-workspace.yaml`.
- **App em Expo:** roda em development build (`expo-dev-client`), nunca no Expo Go. Compilar com `pnpm app:android` na primeira vez e ao adicionar ou remover lib nativa ou config plugin; mudança só de JS apenas recarrega.
- **Pastas nativas geradas (CNG):** `android/` e `ios/` são geradas pelo Expo a partir do `app.json` e ficam no `.gitignore`. Nenhuma edição manual nelas: toda mudança nativa vira campo do `app.json` ou config plugin.
- **Metro:** detecção de monorepo do próprio Expo (`expo/metro-config`), sem `watchFolders` manual, salvo se faltar algo.
- **Navegação:** Expo Router, com rotas definidas por arquivos em `src/app/`. Uma pasta por rota, com a tela no `index.tsx` (`delete-account/index.tsx`, não `delete-account.tsx`). Rotas tipadas ligadas (`experiments.typedRoutes`): `href` ou `router.push` para rota inexistente dá erro de tipo.
- **Deep link:** `scheme` `pokenote`, definido no `app.json`. Só minúsculas e sem a palavra "Pokémon".
- **Validação na API:** `fastify-type-provider-zod`, usando os schemas de `contracts` em `body`, `querystring` e `response`. Sem Swagger.
- **Autenticação:** JWT único com validade de 7 dias e renovação deslizante; revogação por tokenVersion no usuário (ver RN03). Refresh token com rotação fica para a fase 2: o dado é de baixo risco e isso corta quase um dia de trabalho. Senha com argon2.
- **Token no app:** `expo-secure-store` para guardar o JWT criptografado pelo Android Keystore.
- **Variáveis do app:** `EXPO_PUBLIC_*` em `apps/mobile/.env`, lidas via `process.env` (`EXPO_PUBLIC_API_URL`, `EXPO_PUBLIC_CONTACT_EMAIL`). Só valores públicos: vão embutidos no bundle.
- **Arquivos de rota finos:** cada arquivo em `src/app/` só lê os parâmetros e renderiza a tela de `src/screens/`, onde fica a lógica.
- **Proteção por sessão:** o layout raiz usa `Stack.Protected` com a sessão como `guard`: sem token só existe o grupo `(auth)`, com token só existe o `(app)`. Nenhuma tela redireciona à mão; login, logout e 401 só mudam a sessão.
- **Rede ruim:** TanStack Query com `retry` nas consultas e nas mutações de registro de partida, e atualização otimista na lista de partidas.
- **Erros:** formato único de erro na API (`{ code, message, details? }`), tratado num error-handler do Fastify.
- **Hospedagem:** Render, Railway ou Fly.io + Postgres gerenciado. Escolher pelo plano gratuito vigente.
- **Qualidade:** ESLint + Prettier compartilhados na raiz; GitHub Actions com lint e verificação de tipos em todo PR.

## 3. Escopo funcional do MVP

O MVP tem cinco módulos: conta, arquétipos, decks, partidas e estatísticas. Cada requisito (RF) e regra de negócio (RN) tem um código para virar tarefa.

### 3.1 Conta

- **RF01** Cadastro com nome de exibição, e-mail e senha.
- **RF02** Login com e-mail e senha.
- **RF03** Sessão persistente: ao abrir o app, se houver token salvo, entra direto e valida com GET /me; se a resposta for 401, vai para o login.
- **RF04** Logout local: apaga o token do `expo-secure-store` e limpa o cache do TanStack Query.
- **RF05** Exclusão de conta pelo app, com confirmação digitando "EXCLUIR". Apaga usuário, decks, partidas e jogos.
- **RN01** E-mail único, salvo em minúsculas. Senha com no mínimo 8 caracteres, regra conferida só no cadastro: o login aceita qualquer senha e quem responde se está certa é a API.
- **RN02** Mensagem de erro de login genérica ("e-mail ou senha inválidos"), sem dizer qual dos dois está errado.
- **RN03** Token JWT com validade de 7 dias, com sub (id do usuário) e tv (tokenVersion). Toda requisição autenticada busca o usuário e responde 401 se ele não existir ou se tv for diferente de User.tokenVersion. Renovação deslizante: se o token foi emitido há mais de 24 horas, a resposta traz um token novo (mais 7 dias) no header x-renewed-token, e o app substitui o salvo. Quem usa o app pelo menos uma vez por semana nunca precisa logar de novo. Incrementar tokenVersion invalida todos os tokens do usuário na hora.

### 3.2 Arquétipos

- **RF06** Catálogo de arquétipos fornecido pela API (`GET /archetypes`), populado por seed com os 15 a 20 decks mais jogados do Standard atual, mais "Outro".
- **RF07** Seletor de arquétipo com busca por nome e alias, mostrando primeiro os 5 arquétipos que o usuário mais enfrentou.
- **RN04** Arquétipos nunca são apagados, só desativados (`active = false`). Desativados não aparecem no seletor, mas continuam nas partidas antigas e nas estatísticas.
- **RN05** Ao escolher "Outro", o usuário pode digitar um nome livre (até 40 caracteres), salvo em `opponentCustomName` e mostrado no histórico e no detalhe. Nas estatísticas, todas as partidas "Outro" formam **um matchup só**, qualquer que seja o nome livre: os nomes livres servem à curadoria do catálogo (abaixo), não ao agrupamento.
- **RN06** Cada arquétipo guarda `externalId` (identificador do Limitless TCG) para a sincronização futura. No MVP é preenchido à mão no seed, quando conhecido.

**Curadoria do catálogo a partir do "Outro"**

Os nomes livres digitados em "Outro" são a fonte de sugestões de arquétipos novos. Não há botão de sugestão no MVP; a sugestão explícita fica para a fase 3.

- **RN06b** Uma vez por semana, e depois de cada coleção nova, rodar a consulta abaixo. Nomes enfrentados por 3 ou mais usuários diferentes são candidatos a entrar no catálogo.
- **RN06c** Ao cadastrar um arquétipo novo no seed, rodar o script de mesclagem: as partidas "Outro" com aqueles nomes livres passam a apontar para o arquétipo novo, e os nomes viram `aliases` dele. A partir daí, essas partidas saem da linha "Outro" das estatísticas e contam no arquétipo novo.

```sql
SELECT lower(trim("opponentCustomName")) AS nome,
       count(*)                          AS partidas,
       count(DISTINCT "userId")          AS usuarios
FROM "Match"
WHERE "opponentCustomName" IS NOT NULL
GROUP BY 1
ORDER BY usuarios DESC, partidas DESC
LIMIT 20;
```

```ts
// apps/api/scripts/merge-custom-archetype.ts
// uso: pnpm merge-archetype raging-bolt-ex "raging bolt" "raging bolt ogerpon" "bolt"
const target = await prisma.archetype.findUniqueOrThrow({ where: { slug } });
const outro = await prisma.archetype.findUniqueOrThrow({ where: { slug: 'outro' } });

await prisma.$transaction([
  prisma.match.updateMany({
    where: {
      opponentArchetypeId: outro.id,
      opponentCustomName: { in: names, mode: 'insensitive' },
    },
    data: { opponentArchetypeId: target.id, opponentCustomName: null },
  }),
  prisma.archetype.update({
    where: { id: target.id },
    data: { aliases: { set: [...new Set([...target.aliases, ...names])] } },
  }),
]);
```

### 3.3 Decks

- **RF08** Criar deck com nome (obrigatório, até 40 caracteres), arquétipo (obrigatório) e lista em texto (opcional, colada do TCG Live).
- **RF09** Editar nome, arquétipo e lista.
- **RF10** Arquivar e desarquivar deck.
- **RF11** Excluir deck, com confirmação.
- **RF12** Listar decks não arquivados com resumo: total de partidas, V-D-E e taxa de vitória. O resumo conta só partidas com resultado (as em andamento ficam de fora).
- **RN07** Deck arquivado não aparece no registro de partida, mas continua no histórico e nas estatísticas (com filtro "incluir arquivados").
- **RN08** Excluir um deck com partidas exige confirmação reforçada e apaga as partidas dele. A tela sugere arquivar em vez de excluir.
- **RN09** A lista em texto não é interpretada no MVP; só é guardada e exibida, com botão de copiar.
- **RF25** Definir um deck como o **deck ativo** (o deck "selecionado"). Ele já vem escolhido no registro de partida, no filtro de deck do histórico e no filtro de deck das estatísticas; o usuário pode trocar o filtro para outro deck ou "Todos".
- **RN29** Deck ativo ("ativo" aqui é o selecionado, não o oposto de arquivado):
  - no máximo um por usuário (`Deck.isActive` com índice único parcial por usuário), nunca arquivado nem excluído;
  - com pelo menos um deck não arquivado, sempre há um ativo: o primeiro deck criado vira o ativo, e o mesmo vale para um deck criado ou desarquivado quando não há ativo; arquivar ou excluir o ativo passa o posto para o deck não arquivado mais recente; sem nenhum deck não arquivado, ninguém fica ativo;
  - só muda por ação do usuário ou pela regra acima: registrar uma partida com outro deck, ou trocar o deck de uma partida, não muda o ativo;
  - ativar um deck arquivado é rejeitado;
  - o app descobre o ativo pelo campo `isActive` da lista de decks (`/me` e `/login` não trazem o ativo) e recarrega a lista depois de criar, arquivar, desarquivar ou excluir um deck.

### 3.4 Partidas

- **RF13** Registrar a partida **jogo a jogo**, acompanhando a rodada enquanto ela acontece:
  1. criar a partida com deck, contexto, formato (MD1 ou MD3), oponente (opcional), notas (opcional) e data (padrão: agora), ainda sem jogos;
  2. adicionar os jogos um a um, cada um salvo ao ser preenchido;
  3. completar ou corrigir depois: deck, oponente, notas, data, contexto, formato e tempo esgotado podem ser preenchidos ou trocados a qualquer momento.
- **RF14** Para cada jogo: resultado (vitória ou derrota; jogo não empata) e quem começou (eu, oponente ou não sei).
- **RF15** Marcar "tempo esgotado" (endedOnTime) quando a rodada acabar no tempo: a partida termina na hora com os jogos já registrados. Vence quem tiver mais vitórias de jogo, e com vitórias iguais é empate: MD1 sem jogo é empate; MD3 em 1-0 é vitória, 0-1 é derrota, 0-0 ou 1-1 é empate.
- **RF16** Pré-preenchimento: o formulário abre com o deck ativo e com o último contexto e formato usados (guardados no aparelho).
- **RF17** Após salvar, opção "Registrar próxima rodada", que reabre o formulário já preenchido.
- **RF18** Histórico de partidas em ordem da mais recente, com paginação e filtros por deck e contexto.
- **RF19** Ver detalhes, editar e excluir uma partida, e alterar ou excluir o último jogo dela.
- **RN10** Contextos válidos: `TRAINING`, `LOCAL_LEAGUE`, `LEAGUE_CHALLENGE`, `LEAGUE_CUP`, `REGIONAL`, `OTHER`.
- **RN11** MD1 tem no máximo 1 jogo; MD3, no máximo 3. A partida pode ter 0 jogos enquanto está em andamento. O número do jogo (1, 2 ou 3) é definido pela API, na ordem em que os jogos são adicionados.
- **RN12** A série acaba em MD1 com o jogo registrado e em MD3 quando alguém chega a 2 vitórias ou no 3º jogo. O app para de pedir jogos nesse ponto, e a API rejeita jogo adicionado numa partida que já terminou (pela série ou pelo tempo esgotado).
- **RN13** Resultado da série (calculado na API, nunca enviado pelo app):
  - Um jogo é vitória ou derrota; a API rejeita jogo empatado. O empate (TIE) é só resultado da partida.
  - MD1: o resultado do único jogo; com tempo esgotado sem jogo, empate.
  - MD3: quem tiver mais vitórias de jogo vence (2-0, 2-1 ou, com tempo esgotado, 1-0); vitórias iguais, empate (com tempo esgotado, 0-0 ou 1-1).
  - A API rejeita `endedOnTime = true` numa série já decidida pelos jogos (MD1 com V/D, alguém com 2 vitórias, 3 jogos). Uma MD3 em 1-1 com tempo esgotado termina empatada, sem o jogo 3.
  - Enquanto a série não acabou e o tempo esgotado não foi marcado, o resultado fica **vazio (`null`)**.
- **RN14** O resultado da série é gravado na coluna `result` da partida a cada mudança nos jogos, no formato ou no tempo esgotado, para as estatísticas serem consultas simples. **Resultado vazio = partida em andamento**; não existe campo de status separado. Partida abandonada em andamento (sem jogos, ou parada em 1-1) fica no histórico como "em andamento" até o usuário excluir; não há encerramento automático.
- **RN15** O usuário só vê e altera as próprias partidas e decks. Todo acesso a recurso de outro usuário responde 404.
- **RN16** Data da partida não pode estar no futuro (tolerância de 5 minutos para relógio do aparelho).
- **RN21** O oponente é opcional na criação e continua opcional até o fim: uma partida pode terminar sem oponente informado. Ele pode ser trocado ou apagado a qualquer momento; trocar o oponente sem mandar o nome livre apaga o nome antigo.
- **RN22** O deck da partida pode ser trocado depois de criada. O deck novo precisa ser do usuário, não pode estar excluído nem arquivado (partida antiga de deck arquivado continua válida enquanto o deck não for trocado). Trocar o deck não mexe nos jogos nem no resultado.
- **RN23** Só o último jogo pode ser alterado ou excluído: evita buracos na sequência e evita que corrigir um jogo do meio invalide os seguintes. Para corrigir um jogo anterior, o usuário exclui os jogos depois dele e registra de novo. Excluir o último jogo recalcula a partida, que pode voltar a ficar em andamento.
- **RN24** Tempo esgotado pode ser marcado a qualquer momento enquanto a série não está decidida pelos jogos, inclusive sem jogos, e encerra a partida. Desmarcá-lo reabre a partida. Com ele marcado, não entra jogo novo, mas o último jogo pode ser alterado ou excluído, e o resultado é recalculado.
- **RN25** Trocar o formato de uma partida que já tem jogos revalida a série (uma MD3 com 2 jogos não vira MD1).
- **RN26** Toda operação que quebraria a série responde `VALIDATION_ERROR` com `details` apontando o campo (`/games`, `/index`, `/bestOf`, `/endedOnTime`, `/result`).

### 3.5 Estatísticas

- **RF20** Visão geral: total, V-D-E e taxa de vitória, por todos os decks ou por um deck, **por partida ou por jogo**.
- **RF21** Tabela de matchups: por arquétipo do oponente, V-D-E, taxa de vitória e n, **por partida ou por jogo**, ordenada por n decrescente (desempate pelo id do arquétipo) e paginada.
- **RF22** Quem começa: taxa de vitória por jogo quando eu começo e quando o oponente começa.
- **RF23** Filtros: deck, contexto (todos, só treino, só oficiais), período (últimos 30 dias, 90 dias, tudo) e incluir decks arquivados. A visão geral e os matchups têm ainda a unidade de contagem (por partida ou por jogo).
- **RF24** Tocar num matchup abre o histórico filtrado por aquele deck e arquétipo.
- **RN17** Taxa de vitória = vitórias ÷ (vitórias + derrotas + empates), arredondada para inteiro. Empate conta como não vitória.
- **RN18** Por partida (padrão), a visão geral e os matchups contam só partidas **com resultado**: uma MD3 vencida por 2-1 conta 1 vitória. Por jogo, contam os jogos de **qualquer partida**, com resultado ou em andamento, cada um como foi registrado: a mesma MD3 conta 2 vitórias e 1 derrota. "Quem começa" é sempre por jogo (cada jogo tem seu próprio início) e conta os jogos de qualquer partida; jogos com "não sei" ficam de fora.
- **RN19** Com n menor que 5 (partidas ou jogos, conforme a contagem), a linha mostra o selo "poucos dados" e a porcentagem fica em cinza.
- **RN20** "Oficiais" = todos os contextos exceto `TRAINING` e `OTHER`.
- **RN27** Matchups ignoram partidas sem oponente; "quem começa" e a visão geral as incluem. Uma partida terminada sem oponente entra no V-D-E do deck, mas em nenhum matchup.
- **RN28** Filtro por deck: a API aceita qualquer deck do usuário, arquivado ou não, e com deck escolhido as partidas dele entram mesmo sem "incluir arquivados" (que só vale para "todos os decks"). No app, o filtro de deck da aba Estatísticas lista só os decks não arquivados.

## 4. Modelo de dados

Cinco tabelas no PostgreSQL. A partida guarda o resultado da série já calculado; os jogos ficam numa tabela filha. Todas as chaves são UUID.

| Entidade | Relações | Observação |
| --- | --- | --- |
| User | tem muitos Deck e Match | Exclusão em cascata; `tokenVersion` revoga todos os tokens |
| Archetype | referenciado por Deck e Match | Catálogo global, só desativado |
| Deck | pertence a User; tem muitos Match | Arquivável; `isActive` marca o deck ativo (no máximo um por usuário) |
| Match | pertence a User e Deck, e opcionalmente a Archetype (oponente); tem 0 a 3 Game | `result` calculado pela API; vazio = em andamento |
| Game | pertence a Match | `index` 1, 2 ou 3 |

**Esboço do `schema.prisma`**

```prisma
enum MatchContext {
  TRAINING
  LOCAL_LEAGUE
  LEAGUE_CHALLENGE
  LEAGUE_CUP
  REGIONAL
  OTHER
}

enum GameResult {
  WIN
  LOSS
  TIE
}

enum WentFirst {
  ME
  OPPONENT
  UNKNOWN
}

model User {
  id           String   @id @default(uuid())
  displayName  String
  email        String   @unique
  passwordHash String
  tokenVersion Int      @default(0)   // incrementar = invalidar todos os tokens
  createdAt    DateTime @default(now())
  updatedAt    DateTime @updatedAt
  decks        Deck[]
  matches      Match[]
}

model Archetype {
  id             String   @id @default(uuid())
  slug           String   @unique
  name           String
  aliases        String[]
  iconNames      String[]
  externalSource String?  // "LIMITLESS"
  externalId     String?
  active         Boolean  @default(true)
  sortOrder      Int      @default(100)
  updatedAt      DateTime @updatedAt
  decks          Deck[]
  matches        Match[]  @relation("OpponentArchetype")

  @@unique([externalSource, externalId])
}

model Deck {
  id          String    @id @default(uuid())
  userId      String
  archetypeId String
  name        String
  listText    String?
  archivedAt  DateTime?
  isActive    Boolean   @default(false) // deck ativo; no máximo um por usuário
  createdAt   DateTime  @default(now())
  updatedAt   DateTime  @updatedAt
  user        User      @relation(fields: [userId], references: [id], onDelete: Cascade)
  archetype   Archetype @relation(fields: [archetypeId], references: [id])
  matches     Match[]

  @@unique([userId], where: { isActive: true })
  @@index([userId, archivedAt])
}

model Match {
  id                  String       @id @default(uuid())
  userId              String
  deckId              String
  opponentArchetypeId String?      // null = oponente não informado
  opponentCustomName  String?
  context             MatchContext
  bestOf              Int          // 1 ou 3
  endedOnTime         Boolean      @default(false)
  result              GameResult?  // calculado pela API (RN13); null = em andamento
  notes               String?
  playedAt            DateTime
  createdAt           DateTime     @default(now())
  updatedAt           DateTime     @updatedAt
  user                User         @relation(fields: [userId], references: [id], onDelete: Cascade)
  deck                Deck         @relation(fields: [deckId], references: [id], onDelete: Cascade)
  opponentArchetype   Archetype?   @relation("OpponentArchetype", fields: [opponentArchetypeId], references: [id], onDelete: Restrict)
  games               Game[]

  @@index([userId, playedAt])
  @@index([userId, deckId, opponentArchetypeId])
}

model Game {
  id        String     @id @default(uuid())
  matchId   String
  index     Int        // 1, 2 ou 3
  result    GameResult
  wentFirst WentFirst  @default(UNKNOWN)
  match     Match      @relation(fields: [matchId], references: [id], onDelete: Cascade)

  @@unique([matchId, index])
}
```

**Seed de arquétipos.** Um arquivo `prisma/seed.ts` com um array fixo (`slug`, `name`, `aliases`, `iconNames`, `externalId?`, `sortOrder`), aplicado com upsert por `slug`, mais o registro `outro`. Montar a lista a partir dos resultados recentes de torneios no Limitless TCG.

**Edição de partida.** A partida é editada por partes: o `PATCH /matches/:id` altera só os campos enviados, e os jogos têm rotas próprias (adicionar o próximo, alterar ou excluir o último). Toda rota de jogo grava o jogo e recalcula `result` numa transação só.

## 5. Contratos e endpoints da API

São 20 rotas REST com JSON. Todas, exceto as de autenticação pública, exigem `Authorization: Bearer <token>`. Entrada e saída são validadas pelos schemas de `packages/contracts`.

| Método | Rota | Auth | Descrição |
| --- | --- | --- | --- |
| POST | `/auth/register` | Não | Cria conta e devolve token + usuário |
| POST | `/auth/login` | Não | Devolve token + usuário |
| GET | `/me` | Sim | Dados do usuário logado; usado para validar a sessão ao abrir o app |
| DELETE | `/me` | Sim | Exclui a conta e todos os dados (RF05) |
| GET | `/archetypes` | Sim | Arquétipos ativos + `mostFaced` (top 5 do usuário) |
| GET | `/decks?includeArchived=` | Sim | Decks com resumo V-D-E |
| POST | `/decks` | Sim | Cria deck |
| PATCH | `/decks/:id` | Sim | Edita nome, arquétipo, lista; arquiva ou desarquiva |
| POST | `/decks/:id/activate` | Sim | Torna o deck o ativo do usuário |
| DELETE | `/decks/:id` | Sim | Exclui deck e partidas dele |
| GET | `/matches?deckId=&opponentArchetypeId=&context=&page=&limit=&inc_total=` | Sim | Histórico paginado, mais recente primeiro |
| GET | `/matches/:id` | Sim | Detalhe com jogos |
| POST | `/matches` | Sim | Cria a partida sem jogos (em andamento); oponente opcional |
| PATCH | `/matches/:id` | Sim | Altera só os campos enviados (deck, oponente, notas, data, contexto, formato, tempo esgotado); recalcula `result` |
| DELETE | `/matches/:id` | Sim | Exclui partida |
| POST | `/matches/:id/games` | Sim | Adiciona o próximo jogo; recalcula `result`; devolve a partida inteira |
| PATCH | `/matches/:id/games/:index` | Sim | Altera resultado ou quem começou, só no último jogo; devolve a partida inteira |
| DELETE | `/matches/:id/games/:index` | Sim | Exclui só o último jogo; devolve a partida inteira |
| GET | `/stats/overview?deckId=&scope=&period=&includeArchived=&unit=` | Sim | Visão geral: total, V-D-E e taxa de vitória, por partida ou por jogo |
| GET | `/stats/matchups?(mesmos filtros)&unit=&page=&limit=&inc_total=` | Sim | Matchups por arquétipo do oponente, por partida ou por jogo, paginados |
| GET | `/stats/turn-order?(mesmos filtros)` | Sim | Quem começa: taxa de vitória por jogo começando ou não |

Cada relatório de estatísticas tem a sua rota, para poder ser removido, mudado de tela ou reaproveitado sem mexer nos outros; a aba Estatísticas chama as três em paralelo com os mesmos filtros.

**Schemas principais em `packages/contracts`**

```ts
// enums.ts
export const MatchContext = z.enum(['TRAINING','LOCAL_LEAGUE','LEAGUE_CHALLENGE','LEAGUE_CUP','REGIONAL','OTHER']);
export const GameResult = z.enum(['WIN','LOSS','TIE']);
export const WentFirst = z.enum(['ME','OPPONENT','UNKNOWN']);
export const StatsScope = z.enum(['ALL','TRAINING','OFFICIAL']);
export const StatsPeriod = z.enum(['30D','90D','ALL']);
export const StatsUnit = z.enum(['MATCH','GAME']); // contar partidas ou jogos

// auth.ts
export const RegisterInput = z.object({
  displayName: z.string().trim().min(2).max(30),
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(8).max(72),
});
export const LoginInput = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string(), // sem regras: elas valem só no cadastro
});
export const AuthResponse = z.object({
  token: z.string(), // JWT de 7 dias
  expiresAt: z.string().datetime(),
  user: z.object({ id: z.string().uuid(), displayName: z.string(), email: z.string() }),
});

// deck.ts
export const DeckInput = z.object({
  name: z.string().trim().min(1).max(40),
  archetypeId: z.string().uuid(),
  listText: z.string().max(5000).optional(),
});
export const DeckUpdateInput = DeckInput.partial().extend({ archived: z.boolean().optional() });

// match.ts — partida criada sem jogos; jogos entram um a um
export const MatchCreateInput = z.object({
  deckId: z.string().uuid(),
  opponentArchetypeId: z.string().uuid().optional(),    // oponente opcional
  opponentCustomName: z.string().trim().max(40).optional(),
  context: MatchContext,
  bestOf: z.union([z.literal(1), z.literal(3)]),
  notes: z.string().max(1000).optional(),
  playedAt: z.coerce.date().optional(),                 // padrão: agora
});
export const MatchUpdateInput = z.object({             // só os campos enviados
  deckId: z.string().uuid(),
  opponentArchetypeId: z.string().uuid().nullable(),    // null = não informado
  opponentCustomName: z.string().trim().max(40).nullable(),
  context: MatchContext,
  bestOf: z.union([z.literal(1), z.literal(3)]),
  endedOnTime: z.boolean(),
  notes: z.string().max(1000).nullable(),
  playedAt: z.coerce.date(),
}).partial(); // a API revalida a série com os jogos atuais (getSeriesIssues)
export const GameInput = z.object({ result: GameResult, wentFirst: WentFirst }); // POST /matches/:id/games
export const GameUpdateInput = GameInput.partial();                               // PATCH do último jogo
// Resposta Match: result e opponentArchetype aceitam null (em andamento / não informado); games de 0 a 3.

// stats.ts — um relatório por rota, mesmos filtros
export const StatsQuery = z.object({
  deckId: z.string().uuid().optional(),   // qualquer deck do usuário, arquivado ou não
  scope: StatsScope.default('ALL'),
  period: StatsPeriod.default('ALL'),
  includeArchived: z.coerce.boolean().default(false), // só vale sem deckId
});
export const StatsOverviewQuery = StatsQuery.extend({ unit: StatsUnit.default('MATCH') });
export const StatsMatchupsQuery = StatsOverviewQuery.extend(PageQuery.shape);

const RecordSummary = z.object({ total: z.number(), wins: z.number(), losses: z.number(), ties: z.number(), winRate: z.number() });
export const StatsOverviewResponse = RecordSummary;   // total = partidas ou jogos, conforme unit
export const StatsMatchupsResponse = pageOf(RecordSummary.extend({
  archetype: ArchetypeRef,                            // "Outro" é uma linha só
  lowSample: z.boolean(),
}));
export const StatsTurnOrderResponse = z.object({
  goingFirst: z.object({ games: z.number(), wins: z.number(), winRate: z.number() }),
  goingSecond: z.object({ games: z.number(), wins: z.number(), winRate: z.number() }),
});
```

**Funções puras em `contracts`.** As regras da série ficam em `packages/contracts/src/series.ts` e valem para a série em qualquer ponto (de 0 jogos até o fim): `seriesScore` (placar), `isSeriesFinished` (a partida terminou), `getSeriesIssues` (a série resultante de uma operação é válida?), `getAddGameIssues` (cabe outro jogo?), `getRemoveGameIssues` (pode excluir o último jogo?) e `computeSeriesResult` (RN13; `null` = em andamento). O app usa para o placar ao vivo e para habilitar ou não as ações; a API usa para validar cada operação e gravar `result`. Uma regra, um lugar.

**Erros.** Formato `{ code, message, details? }`. Códigos: `VALIDATION_ERROR` (400), `INVALID_CREDENTIALS` (401), `UNAUTHORIZED` (401: token ausente, expirado, inválido ou com `tokenVersion` desatualizado), `NOT_FOUND` (404), `EMAIL_TAKEN` (409), `INTERNAL` (500). Qualquer 401 fora das rotas de login faz o app limpar o token e voltar para o login.

**Renovação do token.** Um hook `onSend` do Fastify, nas rotas autenticadas, confere o `iat` do token: se tiver mais de 24 horas, assina um novo com o mesmo `tv` e o devolve no header `x-renewed-token`. No app, o cliente HTTP lê esse header em toda resposta e grava o token novo no `expo-secure-store`. Não há endpoint de refresh.

## 6. Telas do app

O app tem 13 telas em duas pilhas: autenticação e área logada com 4 abas e um botão central de registro. Cada tela abaixo descreve o layout de cima para baixo, os estados e as ações, para servir de prompt de mockup.

### 6.1 Navegação

- **`(auth)`** (sem sessão): T01 Login → T02 Cadastro.
- **AppTabs** (com sessão), barra inferior com 5 itens:
  - Partidas → T03 Histórico → T04 Detalhe da partida
  - Decks → T07 Lista de decks → T08 Detalhe do deck
  - **+ Registrar** (botão central destacado) → abre T05 como modal de tela cheia
  - Estatísticas → T10 Estatísticas
  - Perfil → T11 Perfil → T12 Sobre / Política de privacidade / T13 Excluir conta
- **Modais:** T05 Registrar/editar partida, T06 Seletor de arquétipo (bottom sheet), T09 Criar/editar deck.

### 6.2 Diretrizes visuais

- Tema escuro como padrão (uso em ginásio e em casa à noite), com cor de destaque única para ações principais.
- Cores semânticas fixas: vitória verde, derrota vermelho, empate cinza. Sempre acompanhadas de letra (V, D, E), nunca só cor.
- Alvos de toque com pelo menos 48 dp; os botões de resultado no registro com pelo menos 64 dp de altura.
- Arquétipo representado por um selo arredondado com as iniciais ou um ícone genérico de tipo. Sem imagens oficiais.
- Tipografia com números tabulares nas estatísticas, para as colunas alinharem.
- Estados padrão em toda lista: carregando (skeleton), vazio (ilustração simples + ação), erro (mensagem + "Tentar novamente").

### T01 · Login

- **Objetivo:** entrar na conta.
- **Layout:** nome do app e uma frase curta ("Seu diário de partidas e matchups") no topo; campos E-mail e Senha (com botão de mostrar senha); botão principal "Entrar" em largura total; link "Criar conta" abaixo.
- **Estados:** botão com carregamento durante o envio; erro geral acima do botão ("E-mail ou senha inválidos"); erro de campo sob cada campo.
- **Ações:** Entrar → T03. Criar conta → T02.

### T02 · Cadastro

- **Objetivo:** criar conta.
- **Layout:** título "Criar conta"; campos Nome de exibição, E-mail, Senha (com dica "mínimo 8 caracteres") e Confirmar senha; caixa "Li e aceito a política de privacidade", desmarcada, com link que abre a política em um modal; botão "Criar conta"; link "Já tenho conta".
- **Regras:** as duas senhas precisam ser iguais e o aceite é obrigatório. As duas validações são do app: a API não recebe a senha repetida nem o aceite.
- **Estados:** validação em tempo real após sair do campo; erro "Este e-mail já está em uso" no campo E-mail.
- **Ações:** Criar conta → entra logado em T03 (estado vazio com convite para criar o primeiro deck).

### T03 · Histórico de partidas (aba Partidas)

- **Objetivo:** ver e encontrar partidas registradas.
- **Layout:**
  - Cabeçalho "Partidas".
  - Linha de filtros em chips roláveis: Deck (todos ou um; abre no deck ativo), Contexto (todos ou um).
  - Lista agrupada por dia ("Hoje", "Ontem", "23 nov"). Cada item: selo do arquétipo do oponente; nome do oponente em destaque ("Oponente não informado" quando vazio; no "Outro", o nome livre); abaixo, nome do meu deck · contexto · MD1/MD3; à direita, selo do resultado (V verde, D vermelho, E cinza) e o placar da série (2-1, 1-0), ou o selo neutro **"Em andamento"** com o placar parcial quando a partida ainda não tem resultado; pequeno indicador de quem começou no jogo 1.
  - Rolagem infinita com carregamento no fim.
- **Estados:** vazio sem decks ("Crie seu primeiro deck para registrar partidas" + botão → T09); vazio com decks ("Nenhuma partida ainda" + botão "Registrar partida" → T05); vazio por filtro ("Nenhuma partida com esses filtros" + "Limpar filtros").
- **Ações:** tocar no item → T04 (partida em andamento abre T05 para continuar o registro). Puxar para atualizar.

### T04 · Detalhe da partida

- **Objetivo:** ver tudo sobre uma partida e corrigí-la.
- **Layout:**
  - Cartão de resumo: "Meu deck vs Arquétipo do oponente" com os dois selos ("Oponente não informado" quando vazio), resultado grande (Vitória 2-1) ou "Em andamento" com o placar parcial, contexto, formato, data e hora.
  - Lista de jogos: "Jogo 1 · V · Comecei", "Jogo 2 · D · Oponente começou"...; só o último jogo tem as ações de corrigir e excluir.
  - Selo "Tempo esgotado" quando aplicável.
  - Notas em bloco de texto (se houver).
  - Rodapé com botões "Editar" (secundário) e "Excluir" (texto vermelho).
- **Ações:** Editar → T05 em modo edição (partida em andamento: "Continuar registro"). Excluir → diálogo de confirmação → volta para T03 com aviso "Partida excluída".

### T05 · Registrar / editar partida (modal)

- **Objetivo:** registrar uma partida o mais rápido possível, **acompanhando a rodada enquanto ela acontece**. É a tela mais importante do app.
- **Fluxo:** a partida é criada no servidor assim que o usuário toca no primeiro jogo (com deck, contexto e formato já pré-preenchidos), e cada jogo é salvo ao ser preenchido. Fechar o modal no meio não perde nada: a partida fica "em andamento" no histórico e pode ser continuada. O oponente pode ser escolhido a qualquer momento, inclusive depois do último jogo, ou ficar vazio.
- **Layout, de cima para baixo:**
  - Barra superior: "X" para fechar, título "Nova partida" (ou "Editar partida"), indicador "Salvo" ou "Salvando…" à direita.
  - **Meu deck:** campo de seleção com o deck ativo já escolhido (só decks não arquivados).
  - **Oponente (opcional):** campo grande "Escolher arquétipo" que abre T06; depois de escolhido, mostra selo + nome e um "x" para trocar ou limpar. Se for "Outro", aparece um campo de texto "Nome do deck".
  - **Contexto:** chips em linha rolável (Treino, Liga local, League Challenge, League Cup, Regional, Outro), com o último usado selecionado.
  - **Formato:** controle segmentado MD1 | MD3, com o último usado selecionado. Trocar com jogos registrados só é permitido se os jogos couberem no formato novo.
  - **Jogos:** um cartão por jogo. Cada cartão: rótulo "Jogo 1"; dois botões grandes lado a lado (V, D); abaixo, controle segmentado "Quem começou: Eu | Oponente | Não sei". O jogo é salvo ao tocar no resultado. Em MD3, o cartão seguinte aparece só depois de preencher o anterior, e param de aparecer quando a série acaba (`getAddGameIssues`). Só o último cartão pode ser corrigido ou excluído; os anteriores ficam travados.
  - **Placar ao vivo:** linha "Resultado: Vitória 2-1" (ou "Em andamento 1-1") atualizada a cada toque.
  - Opção "Tempo esgotado" (switch), visível desde o início, enquanto a série não estiver decidida (ligá-lo antes do primeiro jogo também cria a partida). Ligado, a partida termina na hora e o placar mostra o resultado; desligado, a partida volta a ficar em andamento.
  - Seção recolhida "Mais detalhes": data e hora (padrão agora) e Notas (texto multilinha).
- **Estados:** salvando (indicador na barra); erro de rede (aviso no topo "Sem conexão. Vamos tentar de novo automaticamente."); erro de série da API mostrado sob o campo apontado em `details`.
- **Ao terminar:** quando a série acaba, aparece o aviso inferior "Partida salva" com o botão "Próxima rodada", que abre T05 com deck, contexto e formato iguais e oponente e jogos vazios.

### T06 · Seletor de arquétipo (bottom sheet)

- **Objetivo:** achar o arquétipo do oponente em 1 ou 2 toques.
- **Layout:** alça de arraste; campo de busca com foco automático; seção "Mais enfrentados" com até 5 itens; seção "Todos" em ordem alfabética; item fixo "Outro" no fim. Cada item: selo + nome + aliases em texto pequeno.
- **Estados:** busca sem resultado mostra "Nenhum arquétipo encontrado" e o atalho "Usar 'Outro' com o nome '\<texto>'".
- **Ações:** tocar seleciona e fecha. Também usado em T09 para o arquétipo do meu deck (sem a seção "Mais enfrentados").

### T07 · Lista de decks (aba Decks)

- **Objetivo:** ver e gerenciar os decks.
- **Layout:** cabeçalho "Decks" com botão "+" à direita; lista de cartões, cada um com selo do arquétipo, nome do deck, arquétipo em texto menor, selo "Ativo" no deck ativo, e uma linha de números "24 partidas · 14-8-2 · 58%"; no fim da lista, link "Ver arquivados (3)".
- **Estados:** vazio ("Você ainda não tem decks" + "Criar deck").
- **Ações:** tocar → T08. "+" → T09.

### T08 · Detalhe do deck

- **Objetivo:** ver o desempenho de um deck e a lista dele.
- **Layout:**
  - Cabeçalho com selo, nome e arquétipo; menu "..." com Definir como ativo (deck não arquivado que ainda não é o ativo), Editar, Arquivar/Desarquivar, Excluir.
  - Faixa de números: Partidas, V-D-E, Taxa de vitória.
  - Atalho "Ver estatísticas deste deck" → T10 já filtrada.
  - Bloco "Lista" com o texto em fonte monoespaçada, recolhido em 8 linhas, com "Expandir" e "Copiar".
  - "Últimas partidas": os 5 itens mais recentes no mesmo formato de T03 e "Ver todas" → T03 filtrada.
- **Ações:** Excluir → diálogo que informa quantas partidas serão apagadas e oferece "Arquivar" como alternativa.

### T09 · Criar / editar deck (modal)

- **Objetivo:** cadastrar um deck em menos de 30 segundos.
- **Layout:** barra com "X", título e "Salvar"; campo Nome; campo Arquétipo (abre T06); área de texto grande "Lista (opcional)" com dica "Cole a lista exportada do TCG Live" e botão "Colar".
- **Ações:** Salvar → volta para a tela de origem. Se veio de T05, o deck novo já fica selecionado.

### T10 · Estatísticas (aba Estatísticas)

- **Objetivo:** responder "quanto eu ganho contra cada deck".
- **Layout:**
  - Filtros no topo: seletor de deck (Todos os decks ou um, **só decks não arquivados**; abre no deck ativo); chips de contexto (Tudo | Treino | Oficiais); chips de período (30 dias | 90 dias | Tudo); chave **"Por partida | Por jogo"** (vale para a visão geral e os matchups).
  - Cartão de visão geral: taxa de vitória em número grande, V-D-E e total de partidas (ou de jogos); barra horizontal dividida em verde, vermelho e cinza.
  - Cartão "Quem começa": duas colunas, "Comecei" e "Oponente começou", cada uma com taxa de vitória e número de jogos.
  - Tabela "Matchups": linhas com selo e nome do arquétipo, V-D-E, n, e uma barra horizontal com a porcentagem ao lado. Linhas com n menor que 5 em cinza com selo "poucos dados". Ordenada por n, com rolagem infinita. "Outro" é uma linha só.
  - Cada bloco carrega da sua rota (`/stats/overview`, `/stats/turn-order`, `/stats/matchups`), em paralelo e com os mesmos filtros; um bloco com erro não derruba os outros.
- **Estados:** vazio ("Registre algumas partidas para ver suas estatísticas"); carregando com skeleton dos cartões.
- **Ações:** tocar numa linha de matchup → T03 filtrada por deck e arquétipo.

### T11 · Perfil (aba Perfil)

- **Objetivo:** conta e informações do app.
- **Layout:** nome e e-mail no topo; seletor de tema (Escuro ou Claro); lista de opções: Sobre (T12), Política de privacidade (tela do app), Sair, Excluir conta (texto vermelho, T13); versão do app no rodapé.
- **Tema:** Escuro é o padrão; não há opção "seguir o sistema". A troca vale na hora, fica salva no aparelho e continua depois de sair da conta.
- **Ações:** Sair → diálogo de confirmação → T01.

### T12 · Sobre

- **Layout:** nome e versão do app; parágrafo curto sobre o propósito; aviso: "App de fã não oficial. Não é afiliado, patrocinado nem aprovado por Nintendo, The Pokémon Company, Creatures ou GAME FREAK."; link para o repositório; contato (só aparece com o e-mail configurado).

### T13 · Excluir conta

- **Objetivo:** cumprir a exigência da Play Store de exclusão de conta dentro do app.
- **Layout:** título de alerta; texto explicando que todos os decks e partidas serão apagados para sempre; campo "Digite EXCLUIR para confirmar"; botão vermelho "Excluir minha conta", habilitado só com o texto correto.
- **Ações:** excluir → limpa a sessão → T01 com aviso "Conta excluída".

## 7. Publicação na Play Store

A meta de 10 dias termina com o app no teste fechado, não em produção. Contas pessoais novas precisam de um período de teste fechado com um número mínimo de testadores antes de liberar a produção; confirmar os números atuais no Play Console.

- [ ] Criar a conta de desenvolvedor e concluir a verificação de identidade (fazer no dia 1, porque não depende do código).
- [ ] Gerar a upload key com `keytool`, guardar as credenciais fora do repositório e configurar `signingConfigs.release`.
- [ ] Ativar o Play App Signing.
- [ ] Gerar o AAB com `./gradlew bundleRelease` e fazer o primeiro upload manualmente no Console.
- [ ] Publicar a política de privacidade numa URL pública (ex.: GitHub Pages): dados coletados (nome, e-mail, partidas), finalidade, retenção, exclusão, contato.
- [ ] Publicar uma página web com instruções para pedir exclusão da conta (exigida além da opção no app).
- [ ] Preencher o formulário de Segurança dos dados: e-mail e nome coletados, dados criptografados em trânsito, exclusão disponível, sem compartilhamento com terceiros.
- [ ] Preencher classificação de conteúdo, público-alvo e categoria.
- [ ] Criar uma conta de demonstração com dados para a revisão do Google (o app exige login).
- [ ] Listagem: nome sem "Pokémon", descrição com o aviso de não afiliação, ícone próprio e capturas de tela sem arte oficial.
- [ ] Convidar os testadores (jogadores da liga) para a faixa de teste fechado.

## 8. Fora do MVP e ajustes futuros

Tudo abaixo foi cortado de propósito para caber em 10 dias. A fase 2 fortalece a base (testes e qualidade); as seguintes adicionam valor para o jogador.

| Fase | Item | Valor | Custo | Observação |
| --- | --- | --- | --- | --- |
| 2 | Testes unitários das regras em `contracts` (série, validação) | Alto | Baixo | Vitest; primeiro alvo |
| 2 | Testes de integração da API com Postgres de teste | Alto | Médio | Jest + `fastify.inject` + Docker |
| 2 | Testes de componentes e E2E no app | Médio | Médio | React Native Testing Library + Maestro |
| 2 | CI com testes + build do AAB + envio automático | Médio | Médio | GitHub Actions + Fastlane `supply` |
| 2 | Monitoramento de erros | Médio | Baixo | Sentry no app e na API |
| 2 | Rate limit e proteção de login | Médio | Baixo | `@fastify/rate-limit` |
| 2 | Refresh token com rotação e sessões por aparelho | Médio | Médio | Access curto + refresh com `familyId`; substitui o JWT de 7 dias |
| 3 | Trocar senha e "sair de todos os aparelhos" | Médio | Baixo | Ambos incrementam `tokenVersion` |
| 3 | Notas por matchup (plano de jogo contra cada arquétipo) | Alto | Baixo | Nova tabela `MatchupNote` |
| 3 | Detalhes do jogo: mulligans, prêmios restantes, motivo do fim | Médio | Baixo | Colunas novas em `Game`, recolhidas na interface |
| 3 | Gráfico de taxa de vitória ao longo do tempo | Médio | Médio | Biblioteca de gráficos (ex.: Victory Native) |
| 3 | Intervalo de confiança (Wilson) nas taxas | Médio | Baixo | Substitui o selo "poucos dados" |
| 3 | Versionamento da lista do deck | Alto | Médio | `DeckVersion`; estatísticas por versão |
| 4 | Sincronização do catálogo com o Limitless TCG | Alto | Médio | Job agendado em `/games/PTCG/decks`; exige chave aprovada |
| 4 | Evento com rodadas e pontuação 3/1/0 | Médio | Médio | Entidade `Event`; sem tie-breaks |
| 4 | Parser da lista do TCG Live + dados de cartas (TCGdex) | Médio | Alto | Contagem, validação de 60 cartas, legalidade |
| 4 | Compartilhar lista por link ou QR code | Médio | Baixo | Deep link no Expo Router |
| 5 | Calculadora de consistência da lista | Alto | Médio | Probabilidades de abertura e de prêmios |
| 5 | Detecção automática do arquétipo pela lista | Médio | Médio | Usa as regras de `cards` do Limitless |
| 5 | Modo offline com fila local de partidas | Médio | Alto | Só se o sinal ruim nos eventos virar reclamação recorrente |
| 5 | Metagame agregado entre usuários | Alto | Alto | Precisa de base de usuários e consentimento |

**Fora de vez:** MD5, tie-breaks (OMW%), formato Expanded, construtor visual de deck com imagens, monetização.

## 9. Sugestão de divisão em dias

Dez dias úteis: quatro de API, cinco de app e um de publicação. É um ponto de partida para você redistribuir; os códigos ligam cada tarefa aos requisitos da seção 3 e às telas da seção 6.

| Dia | Entregável | Tarefas | Referências |
| --- | --- | --- | --- |
| 1 | Monorepo e contratos | pnpm workspaces, tsconfig base, ESLint/Prettier; `packages/contracts` com enums, schemas e `computeSeriesResult`; conta no Google Play criada | Seções 2 e 5 |
| 2 | Banco e autenticação | Fastify + Prisma + Postgres no Docker; schema, migração e seed de arquétipos; register, login, plugin de auth com tokenVersion, renovação por header, `/me`, `DELETE /me`; error-handler | RF01–RF06, RN01–RN03 |
| 3 | Decks e partidas | CRUD de decks; partidas criadas sem jogos e jogos adicionados um a um, cada operação em transação; cálculo de `result` (vazio = em andamento); paginação (`page`, `limit`, `inc_total`); isolamento por usuário | RF08–RF19, RN07–RN16, RN21–RN26 |
| 4 | Estatísticas e deploy | `GET /stats/overview`, `/stats/matchups` e `/stats/turn-order` com agregados, por partida ou por jogo; `mostFaced` em `/archetypes`; deploy da API e do Postgres; testar as rotas com Insomnia/Bruno | RF20–RF23, RN17–RN20, RN27–RN28 |
| 5 | Base do app | `create-expo-app` + `expo-dev-client`; Metro com o monorepo; `EXPO_PUBLIC_API_URL`; tema; Expo Router (grupos `(auth)` e `(app)` com `Stack.Protected`); cliente HTTP com token no `expo-secure-store`, leitura do x-renewed-token e logout em 401; T01 e T02 | T01, T02, RF03 |
| 6 | Decks no app | T07, T08, T09 e T06 (seletor reutilizável) | T06–T09 |
| 7 | Registro de partida | T05 completa: criação da partida no primeiro jogo, jogos salvos um a um, oponente a qualquer momento, pré-preenchimento, placar ao vivo, tempo esgotado, "Próxima rodada", retry nas mutações | T05, RF13–RF17 |
| 8 | Histórico e estatísticas | T03 com filtros, rolagem infinita e selo "em andamento"; T04 com editar e excluir; T10 com as três rotas, chave por partida/por jogo e navegação para T03 filtrada | T03, T04, T10 |
| 9 | Acabamento | T11, T12, T13; estados vazios, de erro e de carregamento; splash e ícone; assinatura do release e `bundleRelease` de teste; uso real na liga | T11–T13, seção 6.2 |
| 10 | Publicação | Política de privacidade e página de exclusão; listagem; Segurança dos dados; AAB final no teste fechado; README com arquitetura e decisões | Seção 7 |

**Ordem de cortes se atrasar:** (1) notas da partida, (2) filtro de período nas estatísticas, (3) edição de partida (fica só a exclusão), (4) arquivar deck.

**Folga sem testes.** Sem testes na fase 1, o dia 4 tende a sobrar meio período. Use para escrever as regras de série com cuidado e testar à mão os casos de MD3 (2-0, 2-1, 0-0 e 1-1 com tempo esgotado (empate), 1-0 com tempo esgotado (vitória), MD1 com tempo esgotado sem jogo (empate)), além dos de registro jogo a jogo (jogo depois do fim, jogo empatado, alterar jogo que não é o último, trocar MD3 com 2 jogos para MD1, excluir jogo com tempo esgotado). Esses casos também estão nos testes unitários da API (`apps/api/src/modules/matches/service.test.ts`).
