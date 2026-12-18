# apps/api

API REST do pokeNote: Fastify 5, Prisma 7 (adapter `@prisma/adapter-pg`), PostgreSQL 17, Zod 4 via `fastify-type-provider-zod`. Monolito organizado por módulos.

## Estrutura

```
prisma/schema.prisma     generator "prisma-client" → src/generated/prisma (gerado, fora do git)
prisma.config.ts         config do Prisma 7 (schema, migrations, DATABASE_URL)
src/
├─ server.ts             listen + encerramento limpo (SIGINT/SIGTERM)
├─ app.ts                buildApp(): plugins e registro dos módulos
├─ env.ts                variáveis de ambiente validadas com Zod (fail-fast)
├─ lib/
│  ├─ errors.ts          AppError + códigos de erro
│  └─ pagination.ts      paginate(): helper único das listagens (page, limit, inc_total)
├─ test/
│  ├─ prisma-mock.ts     createPrismaMock(): Prisma falso para os testes dos serviços
│  └─ fixtures.ts        makeUser, makeDeck, makeMatch...: dados fictícios
├─ plugins/
│  ├─ prisma.ts          decora app.prisma; SELECT 1 no boot
│  ├─ auth.ts            JWT: app.authenticate (preHandler), app.issueToken, request.currentUser
│  └─ error-handler.ts   converte qualquer erro em { code, message, details? }
└─ modules/<nome>/       routes.ts + service.ts (auth, users, archetypes, decks, matches, stats)
```

## Comandos (dentro de apps/api)

```bash
pnpm dev            # tsx watch, lê .env
pnpm build          # tsup → dist/server.js (inclui @pokenote/contracts no bundle)
pnpm start          # node dist/server.js
pnpm db:generate    # regenera o Prisma Client (também roda no postinstall)
pnpm db:migrate     # prisma migrate dev
pnpm db:studio
pnpm test           # testes unitários (Jest)
pnpm test:watch
```

`.env` local (fora do git); modelo em `.env.example`. O Postgres do Docker está em `localhost:5433`.

## Convenções

- **Imports:** relativos com extensão `.js` (`./env.js`), padrão NodeNext. O Prisma Client vem de `../generated/prisma/client.js`, nunca de `@prisma/client`.
- **Validação:** schemas de entrada e saída vêm de `@pokenote/contracts` e são passados em `schema: { body, querystring, params, response }` da rota. Não declarar schemas Zod de contrato dentro da API.
- **Erros:** em regra de negócio, lançar `new AppError('NOT_FOUND', 'mensagem')`. Nunca montar a resposta de erro à mão: o error-handler formata. Códigos: `VALIDATION_ERROR` 400, `INVALID_CREDENTIALS` 401, `UNAUTHORIZED` 401, `NOT_FOUND` 404, `EMAIL_TAKEN` 409, `INTERNAL` 500.
- **Soft delete:** User, Deck e Match nunca são apagados do banco; excluir é gravar `deletedAt`. Toda consulta filtra `deletedAt: null`, e registro excluído responde 404 como se não existisse. Excluir um deck grava `deletedAt` nele e nas partidas dele na mesma transação; excluir a conta grava `deletedAt` e incrementa `tokenVersion` (derruba os tokens). `Game` não tem soft delete: os jogos entram um a um, e só o último pode ser alterado ou apagado (apagado de fato).
- **E-mail único só entre contas ativas:** índice único parcial (`where: { deletedAt: null }`, preview `partialIndexes`). Buscar sempre com `{ email, deletedAt: null }`; sem o filtro, `findUnique({ where: { email } })` pode devolver uma conta excluída.
- **Isolamento por usuário:** toda consulta de deck ou partida filtra por `userId`; recurso de outro usuário responde 404, nunca 403.
- **Módulos:** cada módulo exporta um plugin Fastify (`FastifyPluginAsyncZod`) em `routes.ts`, registrado em `app.ts` com prefixo; a lógica e o acesso ao Prisma ficam em `service.ts`. Padrão detalhado e templates na skill `api-module` (`.claude/skills/api-module/`): usar ao criar ou alterar módulos e rotas.
- **Variáveis de ambiente:** nova variável entra em `env.ts` (schema Zod) e em `.env.example`. Não usar `process.env` direto fora de `env.ts`.
- **Resultado da série:** sempre calculado na API com `computeSeriesResult` de `contracts` e gravado em `Match.result`; nunca aceito do cliente.
- **Skills x projeto:** as skills em `.claude/skills/` (`fastify-best-practices`, `prisma-client-api`) servem de referência de framework, mas as escolhas deste projeto prevalecem: Zod via `fastify-type-provider-zod` (não TypeBox), Zod em `env.ts` (não `env-schema`), Prisma (não `@fastify/postgres`), Jest nos testes (não `node:test` nem Vitest), `tsx` em dev e `tsup` no build (não `--experimental-strip-types`).
- **Agregados:** totais como V-D-E e mais enfrentados vêm de um `groupBy` numa consulta só para todos os itens. Nunca uma consulta por item nem `include` de partidas só para contar.
- **Listagens:** toda rota de listagem usa `PageQuery` (`page`, `limit`, `inc_total`) e `pageOf(Item)` de `contracts`, e o helper `paginate(query, { findMany, count })` de `lib/pagination.ts`. O `findMany` recebe `...args` e ordena com desempate por `id`; o `count` usa o mesmo `where` e só roda com `inc_total=true`. Para montar DTOs, mapear `items` depois: `{ ...page, items: page.items.map(toDto) }`. Não paginar à mão nem fazer `count` fora do helper.
- **Documentação das rotas:** [docs/api-rotas.md](../../docs/api-rotas.md) é a referência das rotas para o front. Toda rota criada, alterada ou removida atualiza esse arquivo na mesma mudança: linha no sumário e seção no módulo com auth, schemas de `contracts`, tabela de campos, exemplo de requisição, exemplo de resposta e erros possíveis. Exemplos com dados fictícios, nunca dados reais.
- **Auth:** JWT de 7 dias com `sub` e `tv` (tokenVersion); renovação deslizante pelo header `x-renewed-token` (já exposto no CORS). Sem endpoint de refresh.
- **Testes unitários:** Jest em modo ESM (`--experimental-vm-modules`, porque o Prisma Client gerado usa `import.meta`) com `@swc/jest`, que só remove os tipos. Arquivo `*.test.ts` ao lado do testado; `jest`, `describe` e `expect` vêm de `@jest/globals`. Os serviços recebem o `PrismaClient` por parâmetro: o teste passa o `createPrismaMock()` de `src/test/`, sem banco, configura os retornos com `mockResolvedValue` e confere as chamadas (filtro por `userId` e `deletedAt`, dados gravados, `Match.result` calculado). Regra de negócio nova ou alterada num serviço ganha teste na mesma mudança.
