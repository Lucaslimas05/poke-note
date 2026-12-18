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
pnpm test                               # testes unitários da API (Jest)

pnpm app:android                        # compila e instala o app (development build)
```

Mais detalhes em [apps/mobile/README.md](apps/mobile/README.md) e nas rotas da API em [docs/api-rotas.md](docs/api-rotas.md).

## Testes

A API tem testes unitários com Jest. Eles testam a lógica de cada módulo sem banco de dados: o Prisma é trocado por uma versão falsa, então rodam em menos de um segundo e não precisam do Docker.

```bash
pnpm test                                # na raiz: roda os testes de todos os pacotes
pnpm --filter @pokenote/api test:watch   # roda de novo a cada arquivo salvo
```

O que está coberto:

- **Partidas:** resultado da série em MD1 e MD3, tempo esgotado, jogo depois do fim da partida, só o último jogo pode ser alterado ou excluído.
- **Decks:** resumo de vitórias, derrotas e empates, e qual deck fica ativo ao criar, arquivar, ativar ou excluir.
- **Conta:** senha gravada só como hash, mesmo erro para e-mail inexistente e senha errada, exclusão da conta.
- **Isolamento:** consultas sempre filtradas pelo usuário logado.
- **Paginação** das listagens.

Os arquivos `*.test.ts` ficam ao lado do código que testam, em `apps/api/src`. O app e o pacote `contracts` ainda não têm testes, e os testes de integração da API com um Postgres de teste estão previstos para a próxima fase.

## Segurança

Como o app guarda conta e histórico de partidas, a API foi feita com estes cuidados:

- **Senhas:** guardadas só como hash Argon2, nunca em texto puro.
- **Login:** a mesma mensagem e o mesmo tempo de resposta para e-mail inexistente e senha errada, para não revelar quem tem conta.
- **Sessão:** token JWT com validade de 7 dias, renovado enquanto o app é usado. No aparelho, fica no armazenamento seguro do sistema (`expo-secure-store`).
- **Encerrar sessões:** cada usuário tem uma versão de token. Ao excluir a conta, ela muda e todos os tokens antigos deixam de valer na hora.
- **Dados isolados:** toda consulta é filtrada pelo usuário logado, então ninguém lê ou altera decks e partidas de outra pessoa.
- **Entrada validada:** body, query e respostas passam pelos schemas Zod de `packages/contracts`.
- **Configuração:** variáveis de ambiente validadas ao subir a API (a `JWT_SECRET` exige pelo menos 32 caracteres). Arquivos `.env` ficam fora do git.

Encontrou uma vulnerabilidade? Reporte de forma privada pela aba **Security** do repositório, em vez de abrir uma issue pública.

## Aviso

Projeto independente de fãs, sem afiliação com The Pokémon Company, Nintendo, Creatures ou Game Freak.
