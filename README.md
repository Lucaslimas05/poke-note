# pokeNote

Diário de partidas para jogadores competitivos de TCG. A ideia é simples: registrar cada partida em poucos segundos e descobrir, com os próprios números, quanto você ganha contra cada arquétipo de deck.

Hoje muita gente que se prepara para torneios anota resultados em planilha ou de cabeça. O pokeNote resolve isso com:

- **Decks:** cadastre seus decks e marque qual está usando no momento.
- **Partidas:** registre melhor de 1 ou melhor de 3, jogo a jogo, com o arquétipo do oponente e onde a partida aconteceu (treino, liga, torneio).
- **Estatísticas:** taxa de vitória por matchup, sempre mostrando quantas partidas entraram na conta.

## Estágio atual

Em desenvolvimento, rumo ao MVP.

| Parte | Situação                                                                                                                   |
| ----- | -------------------------------------------------------------------------------------------------------------------------- |
| API   | Pronta para o MVP: autenticação, usuário, arquétipos, decks, partidas e estatísticas                                       |
| App   | Começando: base do projeto, tema e telas de login e cadastro. Faltam as telas de decks, registro de partida e estatísticas |

Próximos passos: terminar as telas do app, publicar a API e abrir um teste fechado na Google Play.

## Tecnologias

Monorepo com pnpm workspaces, tudo em TypeScript.

| Pasta                | O que é                                                  |
| -------------------- | -------------------------------------------------------- |
| `apps/api`           | API em Node com Fastify, Prisma e PostgreSQL             |
| `apps/mobile`        | App em Expo com Expo Router, NativeWind e TanStack Query |
| `packages/contracts` | Schemas Zod e regras compartilhadas entre a API e o app  |

## Como rodar

Requisitos: Node 22+, pnpm e Docker.

```bash
pnpm install
cp apps/api/.env.example apps/api/.env
cp apps/mobile/.env.example apps/mobile/.env

pnpm db:up                              # Postgres no Docker (porta 5433)
pnpm --filter @pokenote/api db:migrate  # cria as tabelas
pnpm --filter @pokenote/api db:seed     # carrega os arquétipos
pnpm dev:api                            # API em http://localhost:3333

pnpm app:android                        # compila e instala o app (development build)
```

Mais detalhes em [apps/mobile/README.md](apps/mobile/README.md) e nas rotas da API em [docs/api-rotas.md](docs/api-rotas.md).

## Aviso

Projeto independente de fãs, sem afiliação com The Pokémon Company, Nintendo, Creatures ou Game Freak.
