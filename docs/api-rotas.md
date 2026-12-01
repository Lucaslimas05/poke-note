# API — Rotas

Referência das rotas da API para quem consome (app mobile, testes no Bruno/Insomnia). Atualizada a cada rota criada ou alterada.

- **URL base (dev):** `http://localhost:3333`
- **Formato:** JSON em todas as requisições e respostas (`Content-Type: application/json`).
- **Datas:** strings ISO 8601 com fuso (`2026-12-08T15:37:51.000Z`).
- **Schemas:** os formatos de entrada e saída vêm de `@pokenote/contracts`. No app, importe os schemas e os tipos de lá em vez de redeclarar.

## Sumário

| Módulo                    | Método | Rota             | Auth |
| ------------------------- | ------ | ---------------- | ---- |
| [Auth](#auth)             | POST   | `/auth/register` | Não  |
| [Auth](#auth)             | POST   | `/auth/login`    | Não  |
| [Usuário](#usuário)       | GET    | `/me`            | Sim  |
| [Usuário](#usuário)       | DELETE | `/me`            | Sim  |
| [Arquétipos](#arquétipos) | GET    | `/archetypes`    | Sim  |
| [Decks](#decks)           | GET    | `/decks`         | Sim  |
| [Decks](#decks)           | POST   | `/decks`         | Sim  |
| [Decks](#decks)           | PATCH  | `/decks/:id`     | Sim  |
| [Decks](#decks)           | DELETE | `/decks/:id`     | Sim  |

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

`DELETE` e `GET` não têm body: **não mande** `Content-Type: application/json` nelas. Com esse header e body vazio, a API responde `400`.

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

A mensagem é a mesma para e-mail inexistente e senha errada (`"E-mail ou senha inválidos"`); não tente distinguir os dois no app.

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
  "createdAt": "2026-12-01T18:36:12.903Z",
  "updatedAt": "2026-12-01T18:36:12.903Z",
  "summary": { "total": 3, "wins": 1, "losses": 1, "ties": 1, "winRate": 33 }
}
```

- `archivedAt` preenchido = deck arquivado.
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

**Resposta `201`:** o deck criado (formato `Deck`, `summary` zerado).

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

**Resposta `200`:** o deck atualizado (formato `Deck`, com `summary`).

**Erros:** `400 VALIDATION_ERROR` · `401 UNAUTHORIZED` · `404 NOT_FOUND` (não existe ou é de outro usuário)

### DELETE `/decks/:id`

Exclui o deck **e todas as partidas dele**. Antes de chamar, a tela confirma e sugere arquivar.

- **Auth:** sim
- **Schemas:** params `IdParams`

**Requisição:** sem body (e sem `Content-Type`).

**Resposta `204`:** sem body.

**Erros:** `401 UNAUTHORIZED` · `404 NOT_FOUND`
