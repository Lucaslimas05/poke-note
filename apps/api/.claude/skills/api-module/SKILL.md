---
name: api-module
description: Padrão do pokeNote para criar ou alterar módulos e rotas da API (apps/api/src/modules/<nome>), extraído dos módulos auth, users, archetypes e decks. Usar ao implementar um módulo novo (matches, stats...), adicionar, mudar ou remover uma rota, criar schemas em packages/contracts para uma rota, ou revisar se um módulo segue o padrão. Gatilhos: "novo módulo", "nova rota", "endpoint", "CRUD de", "routes.ts", "service.ts", "rota de partidas", "rota de estatísticas".
---

# Módulo da API no padrão pokeNote

Este é o "como fazemos aqui". As regras gerais estão em `CLAUDE.md` (raiz) e `apps/api/CLAUDE.md`; esta skill mostra como elas viram código. As skills `fastify-best-practices` e `prisma-client-api` são referência de framework: quando divergirem daqui, vale o que está aqui.

Esqueletos prontos para copiar: [templates.md](templates.md). Exemplos vivos: `src/modules/decks/` (CRUD completo), `src/modules/archetypes/` (listagem + agregado), `src/modules/auth/` (rotas públicas + erro de unicidade).

## Fluxo

1. **Regra de negócio.** Ler a parte do módulo no documento do MVP e em `docs/alteracoes-mvp.md`. A alteração prevalece sobre o documento. Regra nova combinada na conversa entra em `alteracoes-mvp.md` antes do código.
2. **Contrato** em `packages/contracts/src/<recurso>.ts` (schemas Zod de entrada e saída) e export em `index.ts` se o arquivo for novo.
3. **Service** em `src/modules/<nome>/service.ts`: mappers, consultas Prisma, regras.
4. **Routes** em `src/modules/<nome>/routes.ts`: só HTTP (schema, status, chamar o service).
5. **Registro** em `src/app.ts` com prefixo.
6. **Docs:** `docs/api-rotas.md` (sumário + seção); se mudou o banco, `docs/modelo-de-dados.md`; se implementou uma alteração, aplicá-la em `docs/mvp.md` e removê-la de `alteracoes-mvp.md`.
7. **Verificar:** `pnpm typecheck && pnpm lint` na raiz.

## 1. Contrato (`packages/contracts`)

- Schema e tipo com o **mesmo nome**: `export const DeckInput = z.object(...)` + `export type DeckInput = z.infer<typeof DeckInput>`.
- JSDoc de uma linha dizendo onde o schema é usado: `/** POST /decks */`, `/** GET /decks?includeArchived=&page=&limit= */`.
- Nomes: `<X>Input` (body do POST), `<X>UpdateInput` (PATCH, `= <X>Input.partial().extend({...})`), `<X>ListQuery` (`= PageQuery.extend({...})`), `<X>` (resposta), `<X>ListResponse` (`= pageOf(<X>)`), `<X>Ref` (versão resumida embutida em outros recursos).
- Strings de entrada com `.trim()` e mensagens em português: `.max(40, 'Máximo de 40 caracteres')`.
- Datas sempre `IsoDate` (vira `Date` no código, string ISO no fio). Booleano de query sempre `QueryBoolean` (nunca `z.boolean()` em query). Id de rota sempre `IdParams`.
- Limites e constantes de regra exportados em `UPPER_CASE` (`CUSTOM_NAME_MAX`) para app e API usarem o mesmo número.
- Regra pura usada pelos dois lados (validação de série, cálculo de resultado, `winRate`) fica em `contracts`, nunca duplicada na API.
- Imports relativos com `.ts` (`./common.ts`).

## 2. Service (`service.ts`)

**Assinatura:** funções exportadas soltas (sem classe), recebendo dependências explícitas na ordem `(prisma, userId, id?, input?)`. Nunca recebem `app`, `request` ou `reply`.

```ts
export async function updateDeck(prisma: PrismaClient, userId: string, id: string, input: DeckUpdateInput): Promise<DeckDto>
```

**Tipos:** modelo do Prisma importado de `../../generated/prisma/client.js`; DTO de `@pokenote/contracts` renomeado quando colide (`type Deck as DeckDto`). Modelo com relação: `type DeckWithArchetype = Deck & { archetype: Archetype }`.

**Mappers `toX(model): Dto`:** montam o DTO campo a campo (nunca espalhar o modelo do Prisma, para não vazar `userId`, `deletedAt`, `passwordHash`...). `toXRef` para a versão embutida; `toX` reaproveita `toXRef` com spread. Exportar só os usados fora do módulo (`toArchetypeRef`, `toPublicUser`).

**Isolamento e 404:** helper privado `findOwned<X>(prisma, userId, id)` com `findFirst({ where: { id, userId, deletedAt: null } })` que lança `new AppError('NOT_FOUND', '<X> não encontrado')`. Toda rota com `:id` passa por ele antes de alterar. Outro usuário = 404, nunca 403.

**Referência a outro recurso no body** (ex.: `archetypeId`): usar/criar um `assert<Condição><X>(prisma, id, path)` exportado no módulo dono do recurso. Falha vira `VALIDATION_ERROR` com `details: [{ path: '/campo', message }]`, igual ao erro do Zod, para o app mostrar embaixo do input. No PATCH, só validar se o campo veio e mudou.

**Soft delete:** User, Deck e Match. Toda consulta filtra `deletedAt: null`. Excluir = gravar `deletedAt`; cascata (deck → partidas) num `prisma.$transaction([...])` com o **mesmo** `const now = new Date()`.

**PATCH:** `undefined` mantém o campo (o Prisma ignora `undefined` em `data`). String opcional: `""` limpa → `input.x === undefined ? undefined : input.x || null`. Flag booleana que vira data (`archived` → `archivedAt`): repetir `true` preserva a data original.

**Listagem:** sempre `paginate(query, { findMany, count })` de `lib/pagination.ts`. Montar `where` uma vez e usar nos dois. `orderBy` termina em `id` (desempate). `...args` por último no `findMany`. DTO mapeado depois: `{ ...page, items: page.items.map(toX) }`.

**Agregados** (V-D-E, mais enfrentados): um `groupBy` para todos os ids da página, devolvendo `Map<id, valor>`; retorno antecipado com lista vazia. Nunca consulta por item, nunca `include` de partidas só para contar. Valor padrão para item sem linhas (`EMPTY_SUMMARY`), copiado com spread antes de mutar.

**Erros do banco:** unicidade → `catch` de `Prisma.PrismaClientKnownRequestError` com `code === 'P2002'` e relançar como `AppError`; qualquer outro erro é relançado como está.

**O que o service devolve:**
- o **DTO pronto** quando montar a resposta exige dados extras (resumo, relações): `createDeck`, `listDecks`;
- o **modelo** quando a rota precisa dele (`issueToken(user)`) ou quando a rota junta várias fontes em paralelo (`archetypes`: página + `mostFaced`); aí a rota mapeia com o `toX` exportado.

**Constantes** de módulo no topo em `UPPER_CASE` (`MOST_FACED_LIMIT`, `EMPTY_SUMMARY`, `ACTIVE = { active: true } as const` para filtros reutilizados).

## 3. Routes (`routes.ts`)

- `const <nome>Routes: FastifyPluginAsyncZod = async (app) => { ... }; export default <nome>Routes;`
- Rota sem lógica: valida pelo `schema`, chama o service com `app.prisma` e `request.currentUser.id`, define o status. Nada de Prisma, `if` de regra ou `try/catch` aqui.
- `schema` sempre com `response` por status, usando os schemas de `contracts` (é ele que serializa e corta campos extras).
- **Auth:** módulo todo autenticado (`users`, `archetypes`, `decks`) → `app.addHook('preHandler', app.authenticate)` no topo do plugin, nunca `preHandler` repetido em cada rota. O hook só vale para as rotas desse plugin (não é `fastify-plugin`), mesmo registrado sem prefixo. Módulo com rotas públicas e privadas misturadas → `preHandler: app.authenticate` só nas privadas; rotas públicas (`auth`) não declaram nada.
- Status:
  - `GET`/`PATCH` → 200, retorno direto do handler (`async (request) => service(...)`).
  - `POST` de criação → `reply.status(201).send(x)`, `response: { 201: X }`.
  - `DELETE` → `reply.status(204).send(null)`, `response: { 204: z.null() }`.
- Path relativo ao prefixo: `'/'` e `'/:id'`. O prefixo (`/decks`) fica no `app.register` em `app.ts`.
- Paralelizar chamadas independentes com `Promise.all`.

## 4. Registro (`app.ts`)

Import em ordem alfabética entre os módulos e `await app.register(<nome>Routes, { prefix: '/<nome>' });` depois dos módulos existentes. Plugins (`errorHandler`, `prisma`, `auth`) já estão registrados antes.

## 5. Erros

- Só `throw new AppError(code, mensagem, details?)`. Nunca montar `{ code, message }` à mão nem `reply.status(4xx)`.
- Mensagens em português, curtas, para o usuário final: `'Deck não encontrado'`.
- Código novo: adicionar em `ErrorCode` (`src/lib/errors.ts`), na lista de `apps/api/CLAUDE.md` e na tabela de erros de `docs/api-rotas.md`.

## 6. Documentação da rota (`docs/api-rotas.md`)

- Linha no **Sumário** (módulo com link para a seção, método, rota, auth).
- Seção `## <Módulo>` com o formato do recurso em JSON (uma vez, no topo da seção) e notas sobre campos.
- Uma `### MÉTODO \`/rota\`` por rota, nesta ordem: frase do que faz → `- **Auth:**` → `- **Schemas:**` (nomes de `contracts`) → tabela `Campo | Tipo | Regras` (ou `Query`) → **Requisição** → **Resposta `status`** → **Erros:** `400 VALIDATION_ERROR · 401 UNAUTHORIZED · 404 NOT_FOUND`.
- Listagens apontam para [Paginação](#paginação) em vez de repetir `page`/`limit`/`inc_total`.
- Exemplos com dados fictícios.

## Estilo

- Imports: externos, linha em branco, internos relativos com `.js`; tipos com `import type` ou `type` inline.
- Comentários em português explicando o porquê (`// "" limpa a lista; ausente mantém.`), JSDoc curto nas funções exportadas e helpers não óbvios.
- Nunca citar os códigos do documento do MVP (RF.., RN.., T..) em código, comentários ou commits; escrever a regra por extenso.
- Nada de testes automatizados nesta fase.

## Checklist final

- [ ] Regras conferidas no MVP e em `alteracoes-mvp.md`
- [ ] Schemas em `contracts`, nenhum `z.object` de contrato dentro da API
- [ ] Toda consulta de deck/partida filtra `userId` e `deletedAt: null`
- [ ] Rotas `:id` passam por `findOwned<X>` (404 para recurso alheio)
- [ ] Listagem via `paginate`, `orderBy` terminando em `id`
- [ ] Agregados com um `groupBy` só
- [ ] Resultado da série calculado na API com `computeSeriesResult`, nunca vindo do app
- [ ] Módulo registrado em `app.ts` com prefixo
- [ ] `docs/api-rotas.md` atualizado (sumário + seção), e `modelo-de-dados.md` / `alteracoes-mvp.md` se for o caso
- [ ] `pnpm typecheck && pnpm lint` passando
