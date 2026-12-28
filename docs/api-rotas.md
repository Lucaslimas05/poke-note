# API — Rotas

Referência das rotas da API para quem consome (app mobile, testes no Bruno/Insomnia). Atualizada a cada rota criada ou alterada.

- **URL base (dev):** `http://localhost:3333`
- **Formato:** JSON em todas as requisições e respostas (`Content-Type: application/json`).
- **Datas:** strings ISO 8601 com fuso (`2026-12-08T15:37:51.000Z`).
- **Schemas:** os formatos de entrada e saída vêm de `@pokenote/contracts`. No app, importe os schemas e os tipos de lá em vez de redeclarar.

## Sumário

| Módulo                        | Método | Rota                        | Auth |
| ----------------------------- | ------ | --------------------------- | ---- |
| [Auth](#auth)                 | POST   | `/auth/register`            | Não  |
| [Auth](#auth)                 | POST   | `/auth/login`               | Não  |
| [Usuário](#usuário)           | GET    | `/me`                       | Sim  |
| [Usuário](#usuário)           | DELETE | `/me`                       | Sim  |
| [Arquétipos](#arquétipos)     | GET    | `/archetypes`               | Sim  |
| [Decks](#decks)               | GET    | `/decks`                    | Sim  |
| [Decks](#decks)               | POST   | `/decks`                    | Sim  |
| [Decks](#decks)               | PATCH  | `/decks/:id`                | Sim  |
| [Decks](#decks)               | POST   | `/decks/:id/activate`       | Sim  |
| [Decks](#decks)               | DELETE | `/decks/:id`                | Sim  |
| [Partidas](#partidas)         | GET    | `/matches`                  | Sim  |
| [Partidas](#partidas)         | GET    | `/matches/:id`              | Sim  |
| [Partidas](#partidas)         | POST   | `/matches`                  | Sim  |
| [Partidas](#partidas)         | PATCH  | `/matches/:id`              | Sim  |
| [Partidas](#partidas)         | DELETE | `/matches/:id`              | Sim  |
| [Partidas](#partidas)         | POST   | `/matches/:id/games`        | Sim  |
| [Partidas](#partidas)         | PATCH  | `/matches/:id/games/:index` | Sim  |
| [Partidas](#partidas)         | DELETE | `/matches/:id/games/:index` | Sim  |
| [Estatísticas](#estatísticas) | GET    | `/stats/overview`           | Sim  |
| [Estatísticas](#estatísticas) | GET    | `/stats/matchups`           | Sim  |
| [Estatísticas](#estatísticas) | GET    | `/stats/turn-order`         | Sim  |

## Convenções

### Autenticação

Rotas com **Auth: Sim** exigem o token devolvido no cadastro ou no login:

```
Authorization: Bearer <token>
```

- O token vale **7 dias**.
- **Renovação automática:** se o token tiver mais de 24 horas, a resposta traz um token novo no header `x-renewed-token`. O app deve ler esse header em **toda** resposta e substituir o token salvo. Não há rota de refresh.
- Qualquer `401` fora de `/auth/login` significa sessão inválida (token ausente, expirado, adulterado, ou conta excluída): o app limpa o token e volta para o login.

```ts
const res = await fetch(`${API_URL}/me`, { headers: { Authorization: `Bearer ${token}` } });
const renewed = res.headers.get('x-renewed-token');
if (renewed) await saveToken(renewed);
```

### Paginação

**Toda rota de listagem** é paginada e aceita os mesmos parâmetros, da mais recente para a mais antiga (ou na ordem própria da lista, como o catálogo de arquétipos).

| Query       | Tipo    | Regras                                                                 |
| ----------- | ------- | ---------------------------------------------------------------------- |
| `page`      | número  | 1 ou mais, padrão 1                                                    |
| `limit`     | número  | 0 a 50, padrão 20; `0` = todos os registros de uma vez (ignora `page`) |
| `inc_total` | boolean | opcional, padrão `false`; com `true`, a resposta traz `total`          |

```json
{ "items": [], "total": 42, "nextPage": 2 }
```

- `nextPage` = número da próxima página; `null` = última página. Vem sempre, com ou sem `inc_total`.
- `total` = quantos registros atendem aos filtros, somando todas as páginas. **Só vem com `inc_total=true`** (custa uma consulta a mais): peça só quando a tela mostrar o número.
- Página depois da última vem com `items: []`.
- `limit=0` devolve tudo numa resposta, com `nextPage: null`. O app decide quando usar.
- Ao mudar um filtro, volte para `page=1`.

```ts
let page: number | null = 1;
while (page && userScrolledToEnd()) {
  const res = await api.get('/decks', { params: { page, limit: 20 } });
  render(res.items);
  page = res.nextPage;
}
```

### Requisições sem body

`DELETE`, `GET` e `POST /decks/:id/activate` não têm body: **não mande** `Content-Type: application/json` nelas. Com esse header e body vazio, a API responde `400`.

### Erros

Todo erro tem o mesmo formato:

```json
{ "code": "VALIDATION_ERROR", "message": "Dados inválidos", "details": [] }
```

`details` só aparece em alguns erros (validação, por exemplo).

| `code`                | Status | Quando                                                      |
| --------------------- | ------ | ----------------------------------------------------------- |
| `VALIDATION_ERROR`    | 400    | Body, query ou params inválidos. `details` lista os campos. |
| `INVALID_CREDENTIALS` | 401    | Login com e-mail ou senha errados.                          |
| `UNAUTHORIZED`        | 401    | Token ausente, expirado, inválido ou derrubado.             |
| `NOT_FOUND`           | 404    | Recurso não existe ou é de outro usuário.                   |
| `EMAIL_TAKEN`         | 409    | E-mail já usado por uma conta ativa.                        |
| `INTERNAL`            | 500    | Erro inesperado no servidor.                                |

Exemplo de `VALIDATION_ERROR`:

```json
{
  "code": "VALIDATION_ERROR",
  "message": "Dados inválidos",
  "details": [
    { "path": "/displayName", "message": "Mínimo de 2 caracteres" },
    { "path": "/email", "message": "E-mail inválido" },
    { "path": "/password", "message": "Mínimo de 8 caracteres" }
  ]
}
```

`path` aponta o campo com problema; use para mostrar o erro embaixo do input certo.

---

## Auth

### POST `/auth/register`

Cria a conta e já devolve a sessão.

- **Auth:** não
- **Schemas:** body `RegisterInput` · resposta `AuthResponse`

| Campo         | Tipo   | Regras                                                 |
| ------------- | ------ | ------------------------------------------------------ |
| `displayName` | string | 2 a 30 caracteres, sem espaços nas pontas              |
| `email`       | string | e-mail válido; a API salva sem espaços e em minúsculas |
| `password`    | string | 8 a 72 caracteres                                      |

**Requisição**

```json
{
  "displayName": "Lucas",
  "email": "lucas@exemplo.com",
  "password": "minhasenha123"
}
```

**Resposta `201`**

```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "expiresAt": "2026-12-08T15:37:51.000Z",
  "user": {
    "id": "6421e32e-9d47-4e30-960a-f0b48bfb3575",
    "displayName": "Lucas",
    "email": "lucas@exemplo.com"
  }
}
```

**Erros:** `400 VALIDATION_ERROR` · `409 EMAIL_TAKEN`

### POST `/auth/login`

- **Auth:** não
- **Schemas:** body `LoginInput` · resposta `AuthResponse`

**Requisição**

```json
{
  "email": "lucas@exemplo.com",
  "password": "minhasenha123"
}
```

**Resposta `200`:** mesmo formato do cadastro (`token`, `expiresAt`, `user`).

**Erros:** `400 VALIDATION_ERROR` · `401 INVALID_CREDENTIALS`

A mensagem é a mesma para e-mail inexistente e senha errada (`"E-mail ou senha inválidos"`); não tente distinguir os dois no app. O tamanho da senha não é validado aqui, só no cadastro: senha curta ou vazia também recebe `401`.

---

## Usuário

### GET `/me`

Dados do usuário logado. Use ao abrir o app para validar o token salvo: `200` entra direto, `401` vai para o login.

- **Auth:** sim
- **Schemas:** resposta `PublicUser`

**Requisição:** sem body.

**Resposta `200`**

```json
{
  "id": "6421e32e-9d47-4e30-960a-f0b48bfb3575",
  "displayName": "Lucas",
  "email": "lucas@exemplo.com"
}
```

**Erros:** `401 UNAUTHORIZED`

### DELETE `/me`

Exclui a conta, os decks e as partidas do usuário. Todos os tokens da conta param de funcionar na hora, e o e-mail fica livre para um novo cadastro.

- **Auth:** sim

**Requisição:** sem body.

**Resposta `204`:** sem body. Depois dela, o app limpa o token e volta para o login.

**Erros:** `401 UNAUTHORIZED`

---

## Arquétipos

### GET `/archetypes`

Catálogo para o seletor de arquétipo. Só vêm os ativos, ordenados como devem aparecer.

- **Auth:** sim
- **Schemas:** query `ArchetypeListQuery` · resposta `ArchetypeListResponse`

| Query                        | Tipo    | Regras                                                            |
| ---------------------------- | ------- | ----------------------------------------------------------------- |
| `includeMostFaced`           | boolean | opcional, padrão `false`; com `true`, a resposta traz `mostFaced` |
| `page`, `limit`, `inc_total` |         | veja [Paginação](#paginação)                                      |

`mostFaced` são até 5 arquétipos que o usuário mais enfrentou, do mais para o menos enfrentado (`[]` sem partidas). Peça só na tela que mostra essa seção (seletor no registro de partida). A busca do seletor usa `name` e `aliases`.

**Requisição:** `GET /archetypes?limit=0&includeMostFaced=true`

**Resposta `200`**

```json
{
  "items": [
    {
      "id": "1f0c6a52-7f0e-4b7a-9a59-0d3b8c1f2e10",
      "slug": "dragapult-ex",
      "name": "Dragapult ex",
      "iconNames": ["dragapult"],
      "aliases": ["dragapult"],
      "sortOrder": 10
    }
  ],
  "nextPage": null,
  "mostFaced": [
    {
      "id": "1f0c6a52-7f0e-4b7a-9a59-0d3b8c1f2e10",
      "slug": "dragapult-ex",
      "name": "Dragapult ex",
      "iconNames": ["dragapult"],
      "aliases": ["dragapult"],
      "sortOrder": 10
    }
  ]
}
```

- Sem `includeMostFaced=true`, o campo `mostFaced` não vem. Ele não depende da página: vem igual em qualquer `page`.
- O catálogo é curto (cerca de 20 itens); o seletor pode pedir tudo com `limit=0`.
- Resposta também traz `nextPage` (e `total`, com `inc_total=true`), como toda listagem.

**Erros:** `400 VALIDATION_ERROR` · `401 UNAUTHORIZED`

---

## Decks

Todos os decks retornam no mesmo formato (`Deck`), com o resumo de partidas em `summary`:

```json
{
  "id": "0eb8b345-8fca-40e2-bd12-fc11c35414bc",
  "name": "Dragapult principal",
  "listText": "4 Dreepy\n4 Drakloak\n...",
  "archetype": {
    "id": "1f0c6a52-7f0e-4b7a-9a59-0d3b8c1f2e10",
    "slug": "dragapult-ex",
    "name": "Dragapult ex",
    "iconNames": ["dragapult"]
  },
  "archivedAt": null,
  "isActive": true,
  "createdAt": "2026-12-01T18:36:12.903Z",
  "updatedAt": "2026-12-01T18:36:12.903Z",
  "summary": { "total": 3, "wins": 1, "losses": 1, "ties": 1, "winRate": 33 }
}
```

- `archivedAt` preenchido = deck arquivado.
- `isActive: true` = **deck ativo**, o deck selecionado do usuário: o app o usa como deck padrão ao registrar partida e no filtro de deck do histórico e das estatísticas. Não confundir com "não arquivado".
  - No máximo um por usuário, e nunca arquivado.
  - Com pelo menos um deck não arquivado, sempre há um ativo. O primeiro deck criado vira o ativo; arquivar ou excluir o ativo passa o posto para o deck não arquivado mais recente; criar ou desarquivar um deck quando não há ativo torna esse deck o ativo.
  - Essas trocas automáticas mexem em **outros** decks: depois de criar, arquivar, desarquivar ou excluir um deck, recarregue `GET /decks` para saber qual é o ativo.
  - Criar uma partida com outro deck, ou trocar o deck de uma partida, não muda o ativo.
- `summary.winRate` é inteiro de 0 a 100 (vitórias ÷ total; empate conta como não vitória). Deck sem partidas vem com tudo `0`.

### GET `/decks`

Lista paginada dos decks do usuário, do mais recente para o mais antigo. Veja [Paginação](#paginação).

- **Auth:** sim
- **Schemas:** query `DeckListQuery` · resposta `DeckListResponse`

| Query                        | Tipo    | Regras                                                |
| ---------------------------- | ------- | ----------------------------------------------------- |
| `includeArchived`            | boolean | opcional, padrão `false`; `true` inclui os arquivados |
| `page`, `limit`, `inc_total` |         | veja [Paginação](#paginação)                          |

**Requisição:** `GET /decks?page=1&limit=20&inc_total=true`

**Resposta `200`**

```json
{
  "items": [
    {
      "id": "0eb8b345-8fca-40e2-bd12-fc11c35414bc",
      "name": "Dragapult principal",
      "...": "formato Deck acima"
    }
  ],
  "total": 1,
  "nextPage": null
}
```

**Erros:** `400 VALIDATION_ERROR` · `401 UNAUTHORIZED`

### POST `/decks`

- **Auth:** sim
- **Schemas:** body `DeckInput` · resposta `Deck`

| Campo         | Tipo   | Regras                                               |
| ------------- | ------ | ---------------------------------------------------- |
| `name`        | string | 1 a 40 caracteres, sem espaços nas pontas            |
| `archetypeId` | uuid   | arquétipo ativo de `GET /archetypes`                 |
| `listText`    | string | opcional, até 5000 caracteres; só guardada e exibida |

**Requisição**

```json
{
  "name": "Dragapult principal",
  "archetypeId": "1f0c6a52-7f0e-4b7a-9a59-0d3b8c1f2e10",
  "listText": "4 Dreepy\n4 Drakloak\n..."
}
```

**Resposta `201`:** o deck criado (formato `Deck`, `summary` zerado). Vem com `isActive: true` se o usuário não tinha deck ativo (primeiro deck, ou todos arquivados).

**Erros:** `400 VALIDATION_ERROR` (inclui arquétipo inexistente ou inativo, em `/archetypeId`) · `401 UNAUTHORIZED`

### PATCH `/decks/:id`

Edita, arquiva ou desarquiva. Mande só os campos que mudaram.

- **Auth:** sim
- **Schemas:** params `IdParams` · body `DeckUpdateInput` · resposta `Deck`

| Campo         | Tipo    | Regras                                       |
| ------------- | ------- | -------------------------------------------- |
| `name`        | string  | opcional, 1 a 40 caracteres                  |
| `archetypeId` | uuid    | opcional, arquétipo ativo                    |
| `listText`    | string  | opcional; `""` apaga a lista                 |
| `archived`    | boolean | opcional; `true` arquiva, `false` desarquiva |

**Requisição**

```json
{ "archived": true }
```

**Resposta `200`:** o deck atualizado (formato `Deck`, com `summary`). Arquivar o deck ativo o desmarca e torna ativo o deck não arquivado mais recente; desarquivar quando não há ativo torna este deck o ativo.

**Erros:** `400 VALIDATION_ERROR` · `401 UNAUTHORIZED` · `404 NOT_FOUND` (não existe ou é de outro usuário)

### POST `/decks/:id/activate`

Torna o deck o ativo do usuário. O ativo anterior deixa de ser. Ativar o deck que já é o ativo não muda nada.

- **Auth:** sim
- **Schemas:** params `IdParams` · resposta `Deck`

**Requisição:** `POST /decks/0eb8b345-8fca-40e2-bd12-fc11c35414bc/activate`, sem body (e sem `Content-Type`).

**Resposta `200`:** o deck ativado (formato `Deck`, com `isActive: true` e `summary`).

**Erros:** `400 VALIDATION_ERROR` (deck arquivado, em `/id`) · `401 UNAUTHORIZED` · `404 NOT_FOUND` (não existe ou é de outro usuário)

### DELETE `/decks/:id`

Exclui o deck **e todas as partidas dele**. Antes de chamar, a tela confirma e sugere arquivar. Se era o ativo, o deck não arquivado mais recente assume.

- **Auth:** sim
- **Schemas:** params `IdParams`

**Requisição:** sem body (e sem `Content-Type`).

**Resposta `204`:** sem body.

**Erros:** `401 UNAUTHORIZED` · `404 NOT_FOUND`

## Partidas

A partida é registrada **jogo a jogo**: o app cria a partida sem jogos, adiciona cada jogo ao preencher o cartão e completa o resto (oponente, notas, tempo esgotado) quando quiser. Todas as rotas devolvem a partida no mesmo formato (`Match`):

```json
{
  "id": "7c1e2f0a-3b4d-4e5f-8a9b-0c1d2e3f4a5b",
  "deck": {
    "id": "0eb8b345-8fca-40e2-bd12-fc11c35414bc",
    "name": "Dragapult principal",
    "archetype": {
      "id": "1f0c6a52-7f0e-4b7a-9a59-0d3b8c1f2e10",
      "slug": "dragapult-ex",
      "name": "Dragapult ex",
      "iconNames": ["dragapult"]
    }
  },
  "opponentArchetype": {
    "id": "5a6b7c8d-9e0f-4a1b-8c2d-3e4f5a6b7c8d",
    "slug": "gardevoir-ex",
    "name": "Gardevoir ex",
    "iconNames": ["gardevoir"]
  },
  "opponentCustomName": null,
  "context": "LEAGUE_CUP",
  "bestOf": 3,
  "endedOnTime": false,
  "result": "WIN",
  "notes": null,
  "playedAt": "2026-12-06T14:10:00.000Z",
  "createdAt": "2026-12-06T14:10:02.118Z",
  "updatedAt": "2026-12-06T14:52:40.307Z",
  "games": [
    { "index": 1, "result": "WIN", "wentFirst": "ME" },
    { "index": 2, "result": "LOSS", "wentFirst": "OPPONENT" },
    { "index": 3, "result": "WIN", "wentFirst": "ME" }
  ]
}
```

- `result` (`WIN`, `LOSS`, `TIE`) é **calculado pela API**, nunca enviado pelo app. **`null` = partida em andamento** (não há campo de status).
- Um jogo é sempre **vitória ou derrota** (`WIN` ou `LOSS`). O empate (`TIE`) é só resultado da **partida**, quando o tempo acaba.
- Sem tempo esgotado, a partida termina quando a série acaba (MD1 com o jogo registrado; MD3 com alguém em 2 vitórias ou no 3º jogo).
- **Tempo esgotado** (`endedOnTime: true`) encerra a partida na hora, com os jogos já registrados, inclusive nenhum. Só vale enquanto a série não está decidida. Vence quem tiver mais vitórias de jogo; vitórias iguais, empate:

  | Formato | Placar     | `result` |
  | ------- | ---------- | -------- |
  | MD1     | sem jogo   | `TIE`    |
  | MD3     | 0-0 ou 1-1 | `TIE`    |
  | MD3     | 1-0        | `WIN`    |
  | MD3     | 0-1        | `LOSS`   |

- Desmarcar o tempo esgotado reabre a partida. Com ele marcado, não entra jogo novo, mas o último jogo pode ser alterado ou excluído, e o `result` é recalculado.
- `opponentArchetype: null` = oponente não informado (mostrar "Oponente não informado"). Uma partida pode terminar assim.
- `opponentCustomName` só existe com o arquétipo "Outro" (`slug: "outro"`).
- `games` vem em ordem de `index` (de 0 a 3 jogos). `wentFirst`: `ME`, `OPPONENT` ou `UNKNOWN`.
- `context`: `TRAINING`, `LOCAL_LEAGUE`, `LEAGUE_CHALLENGE`, `LEAGUE_CUP`, `REGIONAL` ou `OTHER`.
- Para o placar ao vivo e para saber quando parar de pedir jogos, use as funções de `@pokenote/contracts` (`seriesScore`, `isSeriesFinished`, `getAddGameIssues`, `getRemoveGameIssues`, `computeSeriesResult`): são as mesmas regras que a API aplica.

**Erros de série.** Toda operação que quebraria a série responde `400 VALIDATION_ERROR` com `details` apontando o campo:

```json
{
  "code": "VALIDATION_ERROR",
  "message": "Dados inválidos",
  "details": [{ "path": "/bestOf", "message": "A partida já tem 2 jogos; MD1 aceita no máximo 1" }]
}
```

| `path`                 | Quando                                                    |
| ---------------------- | --------------------------------------------------------- |
| `/games`               | Jogo adicionado numa partida que já terminou              |
| `/index`               | Alterar ou excluir um jogo que não é o último             |
| `/bestOf`              | Formato novo não cabe nos jogos já registrados            |
| `/endedOnTime`         | Tempo esgotado numa série já decidida pelos jogos         |
| `/result`              | Jogo com `TIE` (jogo é só `WIN` ou `LOSS`)                |
| `/deckId`              | Deck inexistente, de outro usuário, excluído ou arquivado |
| `/opponentArchetypeId` | Arquétipo inexistente ou inativo                          |
| `/opponentCustomName`  | Nome livre com oponente que não é "Outro"                 |

### GET `/matches`

Histórico paginado, da partida mais recente (`playedAt`) para a mais antiga, com os jogos. Veja [Paginação](#paginação).

- **Auth:** sim
- **Schemas:** query `MatchListQuery` · resposta `MatchListResponse`

| Query                        | Tipo | Regras                                      |
| ---------------------------- | ---- | ------------------------------------------- |
| `deckId`                     | uuid | opcional; só partidas desse deck            |
| `opponentArchetypeId`        | uuid | opcional; só partidas contra esse arquétipo |
| `context`                    | enum | opcional; só partidas desse contexto        |
| `page`, `limit`, `inc_total` |      | veja [Paginação](#paginação)                |

**Requisição:** `GET /matches?deckId=0eb8b345-8fca-40e2-bd12-fc11c35414bc&page=1&limit=20`

**Resposta `200`**

```json
{
  "items": [{ "id": "7c1e2f0a-3b4d-4e5f-8a9b-0c1d2e3f4a5b", "...": "formato Match acima" }],
  "nextPage": null
}
```

**Erros:** `400 VALIDATION_ERROR` · `401 UNAUTHORIZED`

### GET `/matches/:id`

Detalhe da partida com os jogos.

- **Auth:** sim
- **Schemas:** params `IdParams` · resposta `Match`

**Requisição:** `GET /matches/7c1e2f0a-3b4d-4e5f-8a9b-0c1d2e3f4a5b`

**Resposta `200`:** a partida (formato `Match`).

**Erros:** `401 UNAUTHORIZED` · `404 NOT_FOUND` (não existe, foi excluída ou é de outro usuário)

### POST `/matches`

Cria a partida **sem jogos**: ela começa em andamento (`result: null`, `games: []`).

- **Auth:** sim
- **Schemas:** body `MatchCreateInput` · resposta `Match`

| Campo                 | Tipo   | Regras                                                          |
| --------------------- | ------ | --------------------------------------------------------------- |
| `deckId`              | uuid   | deck do usuário, não arquivado                                  |
| `opponentArchetypeId` | uuid   | opcional; arquétipo ativo de `GET /archetypes`                  |
| `opponentCustomName`  | string | opcional, 1 a 40 caracteres; só com o arquétipo "Outro"         |
| `context`             | enum   | um dos contextos acima                                          |
| `bestOf`              | número | `1` (MD1) ou `3` (MD3)                                          |
| `notes`               | string | opcional, até 1000 caracteres                                   |
| `playedAt`            | data   | opcional, padrão agora; não pode estar no futuro (tolera 5 min) |

**Requisição**

```json
{
  "deckId": "0eb8b345-8fca-40e2-bd12-fc11c35414bc",
  "context": "LEAGUE_CUP",
  "bestOf": 3
}
```

**Resposta `201`:** a partida criada (formato `Match`, `result: null`, `games: []`).

**Erros:** `400 VALIDATION_ERROR` · `401 UNAUTHORIZED`

### PATCH `/matches/:id`

Altera só os campos enviados e recalcula `result`. Serve para completar a partida (oponente, notas, tempo esgotado) e para corrigir deck, data, contexto ou formato.

- **Auth:** sim
- **Schemas:** params `IdParams` · body `MatchUpdateInput` · resposta `Match`

| Campo                 | Tipo             | Regras                                                                                                                                                        |
| --------------------- | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `deckId`              | uuid             | opcional; deck do usuário, não arquivado. Não mexe nos jogos nem no resultado                                                                                 |
| `opponentArchetypeId` | uuid \| `null`   | opcional; `null` volta a "não informado". Trocar o oponente sem mandar o nome livre o apaga                                                                   |
| `opponentCustomName`  | string \| `null` | opcional; só com o arquétipo "Outro"; `null` apaga                                                                                                            |
| `context`             | enum             | opcional                                                                                                                                                      |
| `bestOf`              | número           | opcional; precisa caber nos jogos já registrados (MD3 com 2 jogos não vira MD1)                                                                               |
| `endedOnTime`         | boolean          | opcional; `true` encerra a partida com os jogos atuais (inclusive nenhum), só com a série não decidida. `false` reabre a partida se a série não tiver acabado |
| `notes`               | string \| `null` | opcional; `""` ou `null` apaga                                                                                                                                |
| `playedAt`            | data             | opcional; não pode estar no futuro                                                                                                                            |

**Requisição**

```json
{ "opponentArchetypeId": "5a6b7c8d-9e0f-4a1b-8c2d-3e4f5a6b7c8d", "endedOnTime": true }
```

**Resposta `200`:** a partida atualizada (formato `Match`).

**Erros:** `400 VALIDATION_ERROR` (veja [erros de série](#partidas)) · `401 UNAUTHORIZED` · `404 NOT_FOUND`

### DELETE `/matches/:id`

Exclui a partida e os jogos dela. Partida em andamento abandonada só sai do histórico assim.

- **Auth:** sim
- **Schemas:** params `IdParams`

**Requisição:** sem body (e sem `Content-Type`).

**Resposta `204`:** sem body.

**Erros:** `401 UNAUTHORIZED` · `404 NOT_FOUND`

### POST `/matches/:id/games`

Adiciona o **próximo** jogo. O número do jogo (`index`) é definido pela API, na ordem em que os jogos chegam. Grava o jogo e recalcula a partida numa transação.

- **Auth:** sim
- **Schemas:** params `IdParams` · body `GameInput` · resposta `Match`

| Campo       | Tipo | Regras                        |
| ----------- | ---- | ----------------------------- |
| `result`    | enum | `WIN` ou `LOSS`               |
| `wentFirst` | enum | `ME`, `OPPONENT` ou `UNKNOWN` |

**Requisição**

```json
{ "result": "WIN", "wentFirst": "ME" }
```

**Resposta `201`:** a partida inteira, já com o jogo e o `result` recalculado.

**Erros:** `400 VALIDATION_ERROR` (partida já terminou, pela série ou pelo tempo esgotado, em `/games`; `TIE`, em `/result`) · `401 UNAUTHORIZED` · `404 NOT_FOUND`

### PATCH `/matches/:id/games/:index`

Altera o resultado ou quem começou. **Só o último jogo** pode ser alterado: para corrigir um anterior, exclua os jogos depois dele e registre de novo.

- **Auth:** sim
- **Schemas:** params `GameParams` (`index` 1, 2 ou 3) · body `GameUpdateInput` · resposta `Match`

| Campo       | Tipo | Regras                    |
| ----------- | ---- | ------------------------- |
| `result`    | enum | opcional; `WIN` ou `LOSS` |
| `wentFirst` | enum | opcional                  |

**Requisição:** `PATCH /matches/7c1e2f0a-3b4d-4e5f-8a9b-0c1d2e3f4a5b/games/3`

```json
{ "result": "LOSS" }
```

**Resposta `200`:** a partida inteira, com o `result` recalculado.

**Erros:** `400 VALIDATION_ERROR` (não é o último jogo, em `/index`; `TIE`, em `/result`; ou decide uma série com tempo esgotado, em `/endedOnTime`) · `401 UNAUTHORIZED` · `404 NOT_FOUND` (partida ou jogo não existe)

### DELETE `/matches/:id/games/:index`

Exclui **só o último jogo** e recalcula a partida, que pode voltar a ficar em andamento. Vale também com tempo esgotado marcado: o `result` é recalculado com os jogos que sobram (MD3 1-0 vira 0-0, empate).

- **Auth:** sim
- **Schemas:** params `GameParams` · resposta `Match`

**Requisição:** `DELETE /matches/7c1e2f0a-3b4d-4e5f-8a9b-0c1d2e3f4a5b/games/3`, sem body (e sem `Content-Type`).

**Resposta `200`:** a partida inteira, sem o jogo excluído.

**Erros:** `400 VALIDATION_ERROR` (não é o último jogo, em `/index`) · `401 UNAUTHORIZED` · `404 NOT_FOUND` (partida ou jogo não existe)

## Estatísticas

Três relatórios, um por rota, todos com os **mesmos filtros** (`StatsQuery`). A visão geral e os matchups contam por partida ou por jogo (`unit`); os matchups também são paginados. A aba Estatísticas chama as três em paralelo com a mesma query.

**O que entra na conta.** Partidas do usuário, não excluídas e com os filtros. Por partida (padrão), só as **com resultado**: partidas em andamento (`result: null`) ficam de fora. Por jogo (`unit=GAME`), contam os jogos de qualquer partida, inclusive em andamento. "Quem começa" também conta os jogos de qualquer partida, inclusive em andamento.

| Query             | Tipo    | Regras                                                                                                                                              |
| ----------------- | ------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `deckId`          | uuid    | opcional; só as partidas desse deck, **arquivado ou não** (com `deckId`, o `includeArchived` não se aplica). No app, o filtro lista só decks ativos |
| `scope`           | enum    | opcional, padrão `ALL`; `TRAINING` = só treino; `OFFICIAL` = todos os contextos exceto `TRAINING` e `OTHER`                                         |
| `period`          | enum    | opcional, padrão `ALL`; `30D` ou `90D` = últimos 30 ou 90 dias pela data da partida (`playedAt`)                                                    |
| `includeArchived` | boolean | opcional, padrão `false`; sem `deckId`, `true` inclui as partidas dos decks arquivados                                                              |

- `winRate` é inteiro de 0 a 100 (vitórias ÷ total; empate conta como não vitória). Sem dados, tudo `0`.
- Sempre mostre o n (`total` ou `games`) junto da porcentagem.

**Erros (as três rotas):** `400 VALIDATION_ERROR` (filtro inválido; deck inexistente, excluído ou de outro usuário, em `/deckId`) · `401 UNAUTHORIZED`

### GET `/stats/overview`

Total, V-D-E e taxa de vitória, **por partida ou por jogo** (`unit`).

- **Auth:** sim
- **Schemas:** query `StatsOverviewQuery` · resposta `StatsOverviewResponse`

| Query                   | Tipo | Regras                                                                                                                                                                                                                              |
| ----------------------- | ---- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| filtros de estatísticas |      | `deckId`, `scope`, `period`, `includeArchived`, como acima                                                                                                                                                                          |
| `unit`                  | enum | opcional, padrão `MATCH`. `MATCH` conta partidas com resultado (MD3 2-1 = 1 vitória). `GAME` conta os jogos de **qualquer partida, com resultado ou em andamento** (MD3 2-1 = 2 vitórias e 1 derrota); `total` vira número de jogos |

**Requisição:** `GET /stats/overview?scope=OFFICIAL&period=90D&unit=GAME`

**Resposta `200`**

```json
{ "total": 42, "wins": 25, "losses": 14, "ties": 3, "winRate": 60 }
```

### GET `/stats/matchups`

V-D-E e taxa de vitória por arquétipo do oponente, **por partida ou por jogo** (`unit`), paginado. Veja [Paginação](#paginação). Ordem: `total` decrescente, com desempate pelo id do arquétipo (estável, mas não alfabético).

- **Auth:** sim
- **Schemas:** query `StatsMatchupsQuery` · resposta `StatsMatchupsResponse`

| Query                        | Tipo | Regras                                                                                                        |
| ---------------------------- | ---- | ------------------------------------------------------------------------------------------------------------- |
| filtros de estatísticas      |      | `deckId`, `scope`, `period`, `includeArchived`, como acima                                                    |
| `unit`                       | enum | opcional, padrão `MATCH`; igual ao da [visão geral](#get-statsoverview). Com `GAME`, conta e ordena por jogos |
| `page`, `limit`, `inc_total` |      | veja [Paginação](#paginação); `total` = quantos arquétipos foram enfrentados com os filtros                   |

**Requisição:** `GET /stats/matchups?deckId=0eb8b345-8fca-40e2-bd12-fc11c35414bc&page=1&limit=20&inc_total=true`

**Resposta `200`**

```json
{
  "items": [
    {
      "archetype": {
        "id": "5a6b7c8d-9e0f-4a1b-8c2d-3e4f5a6b7c8d",
        "slug": "gardevoir-ex",
        "name": "Gardevoir ex",
        "iconNames": ["gardevoir"]
      },
      "total": 12,
      "wins": 8,
      "losses": 3,
      "ties": 1,
      "winRate": 67,
      "lowSample": false
    }
  ],
  "total": 1,
  "nextPage": null
}
```

- Partidas **sem oponente** não entram em nenhuma linha (mas entram na visão geral e em quem começa).
- Todas as partidas contra **"Outro"** formam **uma linha só** (`slug: "outro"`), qualquer que seja o nome livre.
- Arquétipos desativados continuam aparecendo nas partidas antigas.
- `lowSample: true` quando `total` é menor que 5 (partidas ou jogos, conforme o `unit`): mostre o selo "poucos dados" e a porcentagem em cinza.
- Tocar numa linha abre o histórico filtrado: `GET /matches?deckId=…&opponentArchetypeId=…`.

### GET `/stats/turn-order`

Taxa de vitória **por jogo** (não por série) quando eu começo e quando o oponente começa.

- **Auth:** sim
- **Schemas:** query `StatsQuery` · resposta `StatsTurnOrderResponse`

**Requisição:** `GET /stats/turn-order?period=30D`

**Resposta `200`**

```json
{
  "goingFirst": { "games": 50, "wins": 31, "winRate": 62 },
  "goingSecond": { "games": 47, "wins": 22, "winRate": 47 }
}
```

- Usa os jogos de **toda partida, com resultado ou em andamento**, mesmo sem oponente.
- Jogos com quem começou "não sei" (`UNKNOWN`) ficam de fora.
