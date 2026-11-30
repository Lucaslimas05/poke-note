# MVP — Diário de Partidas Pokémon TCG

Nov 27, 2026 · @Lucas

## 1. Visão geral

O MVP é um diário de partidas para jogadores competitivos de Pokémon TCG: registrar cada partida em poucos segundos e ver a taxa de vitória por matchup. Meta: app funcional, API no ar e teste fechado da Play Store iniciado em 10 dias úteis.

**Problema.** Jogadores que se preparam para League Cup e Regional anotam resultados em planilha ou de cabeça, e não sabem com números próprios quanto ganham contra cada arquétipo.

**Público.** Jogadores de Standard que frequentam liga local, League Challenge, League Cup e Regional, e que testam no TCG Live ou no físico.

**Princípios do MVP**

- Registrar uma partida MD1 em até 3 toques depois de escolher o oponente; uma MD3 em até 15 segundos.
- Só o núcleo: conta, decks, partidas e estatísticas. Nada de dados de cartas, imagens ou construtor de deck.
- App online: toda leitura e escrita passa pela API. Rede ruim é tratada com novas tentativas automáticas, não com banco local.
- Estatísticas sempre mostram o número de partidas (n). Sem n, a porcentagem engana.
- Sem testes automatizados na fase 1; entram na fase 2.
- Nome e ícone do app sem "Pokémon", sem logos e sem imagens oficiais. Aviso de não afiliação na tela Sobre e na loja.

**Glossário**

- **Arquétipo:** o tipo de deck, identificado pelo atacante principal (ex.: "Dragapult ex").
- **Partida (série):** o confronto contra um oponente numa rodada. Pode ser MD1 ou MD3.
- **Jogo:** cada game dentro da série.
- **Contexto:** onde a partida aconteceu (treino, liga local, League Challenge, League Cup, Regional).

## 2. Stack e estrutura do monorepo

Um repositório com três pacotes: a API em Node, o app em React Native CLI e um pacote de contratos Zod usado pelos dois. A API é um monolito organizado por módulos.

| Parte | Tecnologias | Responsabilidade |
| --- | --- | --- |
| `apps/api` | Node, TypeScript, Fastify, Prisma, PostgreSQL | Autenticação, regras de negócio, persistência e cálculo das estatísticas |
| `apps/mobile` | React Native CLI, TypeScript, React Navigation, TanStack Query, React Hook Form, Zod | Telas, formulários, cache e sincronização com a API |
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
│     ├─ android/
│     └─ src/
│        ├─ api/             cliente HTTP, renovação de token, hooks do TanStack Query
│        ├─ navigation/      AuthStack, AppTabs, stacks internas
│        ├─ screens/         uma pasta por tela
│        ├─ components/      componentes reutilizáveis
│        ├─ store/           sessão e última configuração de partida
│        └─ theme/           cores, espaçamentos, tipografia
├─ packages/
│  └─ contracts/
│     └─ src/                enums.ts, auth.ts, deck.ts, match.ts, stats.ts, index.ts
├─ pnpm-workspace.yaml
└─ tsconfig.base.json
```

**Decisões técnicas**

- **Gerenciador:** pnpm workspaces. Se o Metro tiver problema com links simbólicos, usar `node-linker=hoisted` no `.npmrc`.
- **Metro:** `watchFolders` apontando para `packages/contracts` e `nodeModulesPaths` para a raiz. Resolver isso no primeiro dia do app.
- **Validação na API:** `fastify-type-provider-zod`, usando os schemas de `contracts` em `body`, `querystring` e `response`. Sem Swagger.
- **Autenticação:** JWT único com validade de 7 dias e renovação deslizante; revogação por tokenVersion no usuário (ver RN03). Refresh token com rotação fica para a fase 2: o dado é de baixo risco e isso corta quase um dia de trabalho. Senha com argon2.
- **Token no app:** `react-native-keychain` para guardar o JWT criptografado pelo Android Keystore.
- **Variáveis do app:** `react-native-config` (`API_URL`).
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
- **RF04** Logout local: apaga o token do keychain e limpa o cache do TanStack Query.
- **RF05** Exclusão de conta pelo app, com confirmação digitando "EXCLUIR". Apaga usuário, decks, partidas e jogos.
- **RN01** E-mail único, salvo em minúsculas. Senha com no mínimo 8 caracteres.
- **RN02** Mensagem de erro de login genérica ("e-mail ou senha inválidos"), sem dizer qual dos dois está errado.
- **RN03** Token JWT com validade de 7 dias, com sub (id do usuário) e tv (tokenVersion). Toda requisição autenticada busca o usuário e responde 401 se ele não existir ou se tv for diferente de User.tokenVersion. Renovação deslizante: se o token foi emitido há mais de 24 horas, a resposta traz um token novo (mais 7 dias) no header x-renewed-token, e o app substitui o salvo. Quem usa o app pelo menos uma vez por semana nunca precisa logar de novo. Incrementar tokenVersion invalida todos os tokens do usuário na hora.

### 3.2 Arquétipos

- **RF06** Catálogo de arquétipos fornecido pela API (`GET /archetypes`), populado por seed com os 15 a 20 decks mais jogados do Standard atual, mais "Outro".
- **RF07** Seletor de arquétipo com busca por nome e alias, mostrando primeiro os 5 arquétipos que o usuário mais enfrentou.
- **RN04** Arquétipos nunca são apagados, só desativados (`active = false`). Desativados não aparecem no seletor, mas continuam nas partidas antigas e nas estatísticas.
- **RN05** Ao escolher "Outro", o usuário pode digitar um nome livre (até 40 caracteres), salvo em `opponentCustomName`. Nas estatísticas, partidas "Outro" são agrupadas pelo nome livre normalizado (minúsculas, sem espaços extras).
- **RN06** Cada arquétipo guarda `externalId` (identificador do Limitless TCG) para a sincronização futura. No MVP é preenchido à mão no seed, quando conhecido.

**Curadoria do catálogo a partir do "Outro"**

Os nomes livres digitados em "Outro" são a fonte de sugestões de arquétipos novos. Não há botão de sugestão no MVP; a sugestão explícita fica para a fase 3.

- **RN06b** Uma vez por semana, e depois de cada coleção nova, rodar a consulta abaixo. Nomes enfrentados por 3 ou mais usuários diferentes são candidatos a entrar no catálogo.
- **RN06c** Ao cadastrar um arquétipo novo no seed, rodar o script de mesclagem: as partidas "Outro" com aqueles nomes livres passam a apontar para o arquétipo novo, e os nomes viram `aliases` dele.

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
- **RF12** Listar decks ativos com resumo: total de partidas, V-D-E e taxa de vitória.
- **RN07** Deck arquivado não aparece no registro de partida, mas continua no histórico e nas estatísticas (com filtro "incluir arquivados").
- **RN08** Excluir um deck com partidas exige confirmação reforçada e apaga as partidas dele. A tela sugere arquivar em vez de excluir.
- **RN09** A lista em texto não é interpretada no MVP; só é guardada e exibida, com botão de copiar.

### 3.4 Partidas

- **RF13** Registrar partida com: deck, arquétipo do oponente, contexto, formato (MD1 ou MD3), jogos, notas (opcional) e data (padrão: agora).
- **RF14** Para cada jogo: resultado (vitória, derrota ou empate) e quem começou (eu, oponente ou não sei).
- **RF15** Marcar "tempo esgotado" (endedOnTime) quando a rodada acabar no tempo. Em MD1 o jogo fica como empate; em MD3 vence quem tiver mais vitórias de jogo (ex.: 1-0), e com vitórias iguais é empate.
- **RF16** Pré-preenchimento: o formulário abre com o último deck, contexto e formato usados (guardados no aparelho).
- **RF17** Após salvar, opção "Registrar próxima rodada", que reabre o formulário já preenchido.
- **RF18** Histórico de partidas em ordem da mais recente, com paginação e filtros por deck e contexto.
- **RF19** Ver detalhes, editar e excluir uma partida.
- **RN10** Contextos válidos: `TRAINING`, `LOCAL_LEAGUE`, `LEAGUE_CHALLENGE`, `LEAGUE_CUP`, `REGIONAL`, `OTHER`.
- **RN11** MD1 tem exatamente 1 jogo. MD3 tem de 1 a 3 jogos.
- **RN12** Numa MD3, o formulário para de pedir jogos quando alguém chega a 2 vitórias. A API rejeita jogos registrados depois que a série já foi decidida.
- **RN13** Resultado da série (calculado na API, nunca enviado pelo app):
  - MD1: o resultado do único jogo. Com tempo esgotado, o jogo é gravado como empate (TIE) e a API rejeita endedOnTime = true com jogo de vitória ou derrota.
  - MD3: quem tiver mais vitórias de jogo vence (2-0, 2-1 ou, com tempo esgotado, 1-0); vitórias iguais, empate. Jogos empatados não contam para nenhum lado.
  - Com tempo esgotado numa MD3, a regra acima decide (1-0 é vitória; 1-1 é empate). A API rejeita `endedOnTime = true` numa série já decidida (alguém com 2 vitórias).
- **RN14** O resultado da série é gravado na coluna `result` da partida a cada criação ou edição, para as estatísticas serem consultas simples.
- **RN15** O usuário só vê e altera as próprias partidas e decks. Todo acesso a recurso de outro usuário responde 404.
- **RN16** Data da partida não pode estar no futuro (tolerância de 5 minutos para relógio do aparelho).

### 3.5 Estatísticas

- **RF20** Visão geral: total de partidas, V-D-E e taxa de vitória, por todos os decks ou por um deck.
- **RF21** Tabela de matchups: por arquétipo do oponente, V-D-E, taxa de vitória e n, ordenada por n decrescente.
- **RF22** Quem começa: taxa de vitória por jogo quando eu começo e quando o oponente começa.
- **RF23** Filtros: deck, contexto (todos, só treino, só oficiais) e período (últimos 30 dias, 90 dias, tudo).
- **RF24** Tocar num matchup abre o histórico filtrado por aquele deck e arquétipo.
- **RN17** Taxa de vitória = vitórias ÷ (vitórias + derrotas + empates), arredondada para inteiro. Empate conta como não vitória.
- **RN18** Estatísticas de série usam a partida; "quem começa" usa o jogo (cada jogo tem seu próprio início). Jogos com "não sei" ficam de fora dessa conta.
- **RN19** Com n menor que 5, a linha mostra o selo "poucos dados" e a porcentagem fica em cinza.
- **RN20** "Oficiais" = todos os contextos exceto `TRAINING` e `OTHER`.

## 4. Modelo de dados

Cinco tabelas no PostgreSQL. A partida guarda o resultado da série já calculado; os jogos ficam numa tabela filha. Todas as chaves são UUID.

| Entidade | Relações | Observação |
| --- | --- | --- |
| User | tem muitos Deck e Match | Exclusão em cascata; `tokenVersion` revoga todos os tokens |
| Archetype | referenciado por Deck e Match | Catálogo global, só desativado |
| Deck | pertence a User; tem muitos Match | Arquivável |
| Match | pertence a User, Deck e Archetype (oponente); tem 1 a 3 Game | `result` calculado pela API |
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
  createdAt   DateTime  @default(now())
  updatedAt   DateTime  @updatedAt
  user        User      @relation(fields: [userId], references: [id], onDelete: Cascade)
  archetype   Archetype @relation(fields: [archetypeId], references: [id])
  matches     Match[]

  @@index([userId, archivedAt])
}

model Match {
  id                  String       @id @default(uuid())
  userId              String
  deckId              String
  opponentArchetypeId String
  opponentCustomName  String?
  context             MatchContext
  bestOf              Int          // 1 ou 3
  endedOnTime         Boolean      @default(false)
  result              GameResult   // calculado pela API (RN13)
  notes               String?
  playedAt            DateTime
  createdAt           DateTime     @default(now())
  updatedAt           DateTime     @updatedAt
  user                User         @relation(fields: [userId], references: [id], onDelete: Cascade)
  deck                Deck         @relation(fields: [deckId], references: [id], onDelete: Cascade)
  opponentArchetype   Archetype    @relation("OpponentArchetype", fields: [opponentArchetypeId], references: [id])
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

**Edição de partida.** O `PATCH` substitui todos os jogos da partida numa única transação (apaga e recria) e recalcula `result`. É mais simples que atualizar jogo a jogo.

## 5. Contratos e endpoints da API

São 15 rotas REST com JSON. Todas, exceto as de autenticação pública, exigem `Authorization: Bearer <token>`. Entrada e saída são validadas pelos schemas de `packages/contracts`.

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
| DELETE | `/decks/:id` | Sim | Exclui deck e partidas dele |
| GET | `/matches?deckId=&opponentArchetypeId=&context=&cursor=&limit=` | Sim | Histórico paginado por cursor, mais recente primeiro |
| GET | `/matches/:id` | Sim | Detalhe com jogos |
| POST | `/matches` | Sim | Cria partida com jogos; calcula `result` |
| PATCH | `/matches/:id` | Sim | Substitui dados e jogos; recalcula `result` |
| DELETE | `/matches/:id` | Sim | Exclui partida |
| GET | `/stats?deckId=&scope=&period=` | Sim | Visão geral, matchups e quem começa numa resposta só |

**Schemas principais em `packages/contracts`**

```ts
// enums.ts
export const MatchContext = z.enum(['TRAINING','LOCAL_LEAGUE','LEAGUE_CHALLENGE','LEAGUE_CUP','REGIONAL','OTHER']);
export const GameResult = z.enum(['WIN','LOSS','TIE']);
export const WentFirst = z.enum(['ME','OPPONENT','UNKNOWN']);
export const StatsScope = z.enum(['ALL','TRAINING','OFFICIAL']);
export const StatsPeriod = z.enum(['30D','90D','ALL']);

// auth.ts
export const RegisterInput = z.object({
  displayName: z.string().trim().min(2).max(30),
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(8).max(72),
});
export const LoginInput = RegisterInput.pick({ email: true, password: true });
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

// match.ts
export const GameInput = z.object({ result: GameResult, wentFirst: WentFirst });
export const MatchInput = z.object({
  deckId: z.string().uuid(),
  opponentArchetypeId: z.string().uuid(),
  opponentCustomName: z.string().trim().max(40).optional(),
  context: MatchContext,
  bestOf: z.union([z.literal(1), z.literal(3)]),
  endedOnTime: z.boolean().default(false),
  games: z.array(GameInput).min(1).max(3),
  notes: z.string().max(1000).optional(),
  playedAt: z.coerce.date(),
}).superRefine(validateSeries); // RN11 e RN12

// stats.ts
export const StatsResponse = z.object({
  overview: z.object({ total: z.number(), wins: z.number(), losses: z.number(), ties: z.number(), winRate: z.number() }),
  matchups: z.array(z.object({
    archetypeId: z.string(), name: z.string(), iconNames: z.array(z.string()),
    total: z.number(), wins: z.number(), losses: z.number(), ties: z.number(),
    winRate: z.number(), lowSample: z.boolean(),
  })),
  turnOrder: z.object({
    goingFirst: z.object({ games: z.number(), wins: z.number(), winRate: z.number() }),
    goingSecond: z.object({ games: z.number(), wins: z.number(), winRate: z.number() }),
  }),
});
```

**Funções puras em `contracts`.** Colocar `validateSeries` e `computeSeriesResult` (RN13) em `packages/contracts/src/series.ts`. O app usa para saber quando parar de pedir jogos; a API usa para gravar `result`. Uma regra, um lugar.

**Erros.** Formato `{ code, message, details? }`. Códigos: `VALIDATION_ERROR` (400), `INVALID_CREDENTIALS` (401), `UNAUTHORIZED` (401: token ausente, expirado, inválido ou com `tokenVersion` desatualizado), `NOT_FOUND` (404), `EMAIL_TAKEN` (409), `INTERNAL` (500). Qualquer 401 fora das rotas de login faz o app limpar o token e voltar para o login.

**Renovação do token.** Um hook `onSend` do Fastify, nas rotas autenticadas, confere o `iat` do token: se tiver mais de 24 horas, assina um novo com o mesmo `tv` e o devolve no header `x-renewed-token`. No app, o cliente HTTP lê esse header em toda resposta e grava o token novo no keychain. Não há endpoint de refresh.

## 6. Telas do app

O app tem 13 telas em duas pilhas: autenticação e área logada com 4 abas e um botão central de registro. Cada tela abaixo descreve o layout de cima para baixo, os estados e as ações, para servir de prompt de mockup.

### 6.1 Navegação

- **AuthStack** (sem sessão): T01 Login → T02 Cadastro.
- **AppTabs** (com sessão), barra inferior com 5 itens:
  - Partidas → T03 Histórico → T04 Detalhe da partida
  - Decks → T07 Lista de decks → T08 Detalhe do deck
  - **+ Registrar** (botão central destacado) → abre T05 como modal de tela cheia
  - Estatísticas → T10 Estatísticas
  - Perfil → T11 Perfil → T12 Sobre / T13 Excluir conta
- **Modais:** T05 Registrar/editar partida, T06 Seletor de arquétipo (bottom sheet), T09 Criar/editar deck.

### 6.2 Diretrizes visuais

- Tema escuro como padrão (uso em ginásio e em casa à noite), com cor de destaque única para ações principais.
- Cores semânticas fixas: vitória verde, derrota vermelho, empate âmbar. Sempre acompanhadas de letra (V, D, E), nunca só cor.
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
- **Layout:** título "Criar conta"; campos Nome de exibição, E-mail, Senha (com dica "mínimo 8 caracteres"); texto pequeno com link para a política de privacidade; botão "Criar conta"; link "Já tenho conta".
- **Estados:** validação em tempo real após sair do campo; erro "Este e-mail já está em uso" no campo E-mail.
- **Ações:** Criar conta → entra logado em T03 (estado vazio com convite para criar o primeiro deck).

### T03 · Histórico de partidas (aba Partidas)

- **Objetivo:** ver e encontrar partidas registradas.
- **Layout:**
  - Cabeçalho "Partidas".
  - Linha de filtros em chips roláveis: Deck (todos ou um), Contexto (todos ou um).
  - Lista agrupada por dia ("Hoje", "Ontem", "23 nov"). Cada item: selo do arquétipo do oponente; nome do oponente em destaque; abaixo, nome do meu deck · contexto · MD1/MD3; à direita, selo do resultado (V verde, D vermelho, E âmbar) e o placar da série (2-1, 1-0); pequeno indicador de quem começou no jogo 1.
  - Rolagem infinita com carregamento no fim.
- **Estados:** vazio sem decks ("Crie seu primeiro deck para registrar partidas" + botão → T09); vazio com decks ("Nenhuma partida ainda" + botão "Registrar partida" → T05); vazio por filtro ("Nenhuma partida com esses filtros" + "Limpar filtros").
- **Ações:** tocar no item → T04. Puxar para atualizar.

### T04 · Detalhe da partida

- **Objetivo:** ver tudo sobre uma partida e corrigí-la.
- **Layout:**
  - Cartão de resumo: "Meu deck vs Arquétipo do oponente" com os dois selos, resultado grande (Vitória 2-1), contexto, formato, data e hora.
  - Lista de jogos: "Jogo 1 · V · Comecei", "Jogo 2 · D · Oponente começou"...
  - Selo "Tempo esgotado" quando aplicável.
  - Notas em bloco de texto (se houver).
  - Rodapé com botões "Editar" (secundário) e "Excluir" (texto vermelho).
- **Ações:** Editar → T05 em modo edição. Excluir → diálogo de confirmação → volta para T03 com aviso "Partida excluída".

### T05 · Registrar / editar partida (modal)

- **Objetivo:** registrar uma partida o mais rápido possível. É a tela mais importante do app.
- **Layout, de cima para baixo:**
  - Barra superior: "X" para fechar, título "Nova partida" (ou "Editar partida"), botão "Salvar" à direita, desabilitado até o formulário estar válido.
  - **Meu deck:** campo de seleção com o último deck usado já escolhido.
  - **Oponente:** campo grande "Escolher arquétipo" que abre T06; depois de escolhido, mostra selo + nome e um "x" para trocar. Se for "Outro", aparece um campo de texto "Nome do deck".
  - **Contexto:** chips em linha rolável (Treino, Liga local, League Challenge, League Cup, Regional, Outro), com o último usado selecionado.
  - **Formato:** controle segmentado MD1 | MD3, com o último usado selecionado.
  - **Jogos:** um cartão por jogo. Cada cartão: rótulo "Jogo 1"; três botões grandes lado a lado (V, D, E); abaixo, controle segmentado "Quem começou: Eu | Oponente | Não sei". Em MD3, o cartão seguinte aparece só depois de preencher o anterior, e param de aparecer quando alguém chega a 2 vitórias.
  - **Placar ao vivo:** linha "Resultado: Vitória 2-1" atualizada a cada toque.
  - Opção "Tempo esgotado" (switch), visível em MD1 e em MD3 enquanto a série não estiver decidida. Em MD1, ligar o switch marca o jogo como E e desabilita os botões V e D; desligar volta o jogo para vazio.
  - Seção recolhida "Mais detalhes": data e hora (padrão agora) e Notas (texto multilinha).
- **Estados:** salvando (botão com carregamento); erro de rede (aviso no topo "Sem conexão. Vamos tentar de novo automaticamente."); fechar com dados preenchidos pede confirmação de descarte.
- **Após salvar:** fecha o modal e mostra um aviso inferior "Partida salva" com o botão "Próxima rodada", que reabre T05 com deck, contexto e formato iguais e oponente e jogos vazios.

### T06 · Seletor de arquétipo (bottom sheet)

- **Objetivo:** achar o arquétipo do oponente em 1 ou 2 toques.
- **Layout:** alça de arraste; campo de busca com foco automático; seção "Mais enfrentados" com até 5 itens; seção "Todos" em ordem alfabética; item fixo "Outro" no fim. Cada item: selo + nome + aliases em texto pequeno.
- **Estados:** busca sem resultado mostra "Nenhum arquétipo encontrado" e o atalho "Usar 'Outro' com o nome '\<texto>'".
- **Ações:** tocar seleciona e fecha. Também usado em T09 para o arquétipo do meu deck (sem a seção "Mais enfrentados").

### T07 · Lista de decks (aba Decks)

- **Objetivo:** ver e gerenciar os decks.
- **Layout:** cabeçalho "Decks" com botão "+" à direita; lista de cartões, cada um com selo do arquétipo, nome do deck, arquétipo em texto menor, e uma linha de números "24 partidas · 14-8-2 · 58%"; no fim da lista, link "Ver arquivados (3)".
- **Estados:** vazio ("Você ainda não tem decks" + "Criar deck").
- **Ações:** tocar → T08. "+" → T09.

### T08 · Detalhe do deck

- **Objetivo:** ver o desempenho de um deck e a lista dele.
- **Layout:**
  - Cabeçalho com selo, nome e arquétipo; menu "..." com Editar, Arquivar/Desarquivar, Excluir.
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
  - Filtros no topo: seletor de deck (Todos os decks ou um); chips de contexto (Tudo | Treino | Oficiais); chips de período (30 dias | 90 dias | Tudo).
  - Cartão de visão geral: taxa de vitória em número grande, V-D-E e total de partidas; barra horizontal dividida em verde, vermelho e âmbar.
  - Cartão "Quem começa": duas colunas, "Comecei" e "Oponente começou", cada uma com taxa de vitória e número de jogos.
  - Tabela "Matchups": linhas com selo e nome do arquétipo, V-D-E, n, e uma barra horizontal com a porcentagem ao lado. Linhas com n menor que 5 em cinza com selo "poucos dados". Ordenada por n.
- **Estados:** vazio ("Registre algumas partidas para ver suas estatísticas"); carregando com skeleton dos cartões.
- **Ações:** tocar numa linha de matchup → T03 filtrada por deck e arquétipo.

### T11 · Perfil (aba Perfil)

- **Objetivo:** conta e informações do app.
- **Layout:** nome e e-mail no topo; lista de opções: Sobre (T12), Política de privacidade (abre o navegador), Sair, Excluir conta (texto vermelho, T13); versão do app no rodapé.
- **Ações:** Sair → diálogo de confirmação → T01.

### T12 · Sobre

- **Layout:** nome e versão do app; parágrafo curto sobre o propósito; aviso: "App de fã não oficial. Não é afiliado, patrocinado nem aprovado por Nintendo, The Pokémon Company, Creatures ou GAME FREAK."; link para o repositório; contato.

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
| 2 | Testes de integração da API com Postgres de teste | Alto | Médio | Vitest + `fastify.inject` + Docker |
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
| 4 | Compartilhar lista por link ou QR code | Médio | Baixo | Deep link no React Navigation |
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
| 3 | Decks e partidas | CRUD de decks; CRUD de partidas com jogos em transação; cálculo de `result`; paginação por cursor; isolamento por usuário | RF08–RF19, RN07–RN16 |
| 4 | Estatísticas e deploy | `GET /stats` com SQL agregado; `mostFaced` em `/archetypes`; deploy da API e do Postgres; testar as rotas com Insomnia/Bruno | RF20–RF23, RN17–RN20 |
| 5 | Base do app | `init` do React Native CLI; Metro com o monorepo; react-native-config; tema; React Navigation (AuthStack + AppTabs); cliente HTTP com token no keychain, leitura do x-renewed-token e logout em 401; T01 e T02 | T01, T02, RF03 |
| 6 | Decks no app | T07, T08, T09 e T06 (seletor reutilizável) | T06–T09 |
| 7 | Registro de partida | T05 completa: pré-preenchimento, cartões de jogo, placar ao vivo, tempo esgotado, "Próxima rodada", retry nas mutações | T05, RF13–RF17 |
| 8 | Histórico e estatísticas | T03 com filtros e rolagem infinita; T04 com editar e excluir; T10 com filtros e navegação para T03 filtrada | T03, T04, T10 |
| 9 | Acabamento | T11, T12, T13; estados vazios, de erro e de carregamento; splash e ícone; assinatura do release e `bundleRelease` de teste; uso real na liga | T11–T13, seção 6.2 |
| 10 | Publicação | Política de privacidade e página de exclusão; listagem; Segurança dos dados; AAB final no teste fechado; README com arquitetura e decisões | Seção 7 |

**Ordem de cortes se atrasar:** (1) notas da partida, (2) filtro de período nas estatísticas, (3) edição de partida (fica só a exclusão), (4) arquivar deck.

**Folga sem testes.** Sem testes na fase 1, o dia 4 tende a sobrar meio período. Use para escrever o `computeSeriesResult` com cuidado e testar à mão os casos de MD3 (2-0, 2-1, 1-1 com tempo esgotado (empate), 1-0 com tempo esgotado (vitória)).
