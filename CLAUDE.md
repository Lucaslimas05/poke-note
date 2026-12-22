# pokeNote — Diário de Partidas de TCG

Diário de partidas para jogadores competitivos de TCG: registrar partidas rápido e ver a taxa de vitória por matchup. Projeto de portfólio. A especificação completa do MVP está em `docs/mvp.md` ("MVP — Diário de Partidas Pokémon TCG"); a versão online antiga no claude.ai está desatualizada e não vale mais. Mudanças decididas depois do documento ficam em `docs/alteracoes-mvp.md` e prevalecem sobre ele: registrar ali toda alteração de regra combinada, antes de implementar. Depois de implementada, a alteração é aplicada em `docs/mvp.md` e removida de `alteracoes-mvp.md`.

## Monorepo (pnpm workspaces)

| Pasta                | O que é                                                                 |
| -------------------- | ----------------------------------------------------------------------- |
| `apps/api`           | API Node: Fastify 5 + Prisma 7 + PostgreSQL (veja `apps/api/CLAUDE.md`) |
| `apps/mobile`        | App em Expo: Expo Router + NativeWind (veja `apps/mobile/CLAUDE.md`)    |
| `packages/contracts` | Schemas Zod, enums e regras puras compartilhadas entre API e app        |

- A raiz não tem código de aplicação: só configs compartilhadas (`tsconfig.base.json`, `eslint.config.js`, `.prettierrc`), scripts de atalho, `docker-compose.yml` e o único `pnpm-lock.yaml`.
- `@pokenote/contracts` é consumido como **fonte TypeScript** (`exports` → `src/index.ts`), sem passo de build. Imports relativos dentro dele usam a extensão `.ts` (`./enums.ts`).
- Regras de negócio usadas pelos dois lados (validação de série, `computeSeriesResult`) ficam em `packages/contracts`: uma regra, um lugar.

## Comandos (rodar na raiz)

```bash
pnpm install      # instala tudo (um lockfile só)
pnpm db:up        # Postgres no Docker, porta 5433 no host
pnpm db:down
pnpm dev:api      # API em modo watch na porta 3333
pnpm typecheck    # tsc em todos os pacotes
pnpm test         # testes unitários (API e app)
pnpm lint
pnpm format       # prettier --write
```

## Convenções

- TypeScript strict, ESM (`"type": "module"`), Node >= 22.
- TypeScript fixado em `~6.0`: o `typescript-eslint` ainda não suporta o TS 7. Não atualizar sem checar.
- ESLint: a raiz usa o 10 e ignora `apps/mobile`; o app tem config próprio (`eslint-config-expo`) e ESLint 9, porque o `eslint-plugin-react` que vem nele quebra no 10. O `pnpm lint` roda os dois. Não subir o app para o 10 sem checar.
- Configurações do pnpm ficam em `pnpm-workspace.yaml`, não em `.npmrc` (o pnpm 11 ignora o `.npmrc` para isso). O `esbuild` tem override para uma versão única.
- Prettier: aspas simples, ponto e vírgula, `trailingComma: all`, 100 colunas.
- Testes: unitários com Jest (`pnpm test`). Na API, detalhes em `apps/api/CLAUDE.md`; no app, Jest com `jest-expo` e React Native Testing Library, detalhes em `apps/mobile/CLAUDE.md`. Em `contracts` ainda não há testes.
- Nada de "Pokémon", logos ou imagens oficiais no nome, no ícone ou nos assets do app.
- Não citar os códigos do documento do MVP (RF01, RN13, T05...) no código, em comentários nem em mensagens de commit: quem lê o código não sabe o que eles significam sem abrir o documento. Os documentos de `docs/` são públicos, como o resto do repositório. Escrever a regra em palavras ("calculado pela API, nunca enviado pelo app"), não o código dela.
- Rotas da API documentadas em `docs/api-rotas.md`: criou, alterou ou removeu uma rota, atualiza o doc na mesma mudança (regras em `apps/api/CLAUDE.md`).
- Antes de concluir uma mudança: `pnpm typecheck && pnpm lint && pnpm test`.
