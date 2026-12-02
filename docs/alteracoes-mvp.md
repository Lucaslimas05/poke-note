# Alterações em relação ao documento do MVP

Mudanças decididas durante o desenvolvimento que **substituem** o que está no [documento do MVP](regra-negocio-mvp.md). Quando uma alteração e o documento divergem, vale a alteração.

| #   | Alteração                                                             | Afeta                                                       | Status                                      |
| --- | --------------------------------------------------------------------- | ----------------------------------------------------------- | ------------------------------------------- |
| 1   | [Registro da partida jogo a jogo](#1-registro-da-partida-jogo-a-jogo) | Partidas, jogos, estatísticas, resumo do deck               | Implementada na API; telas do app pendentes |
| 2   | [Estatísticas em três rotas](#2-estatísticas-em-três-rotas)           | Estatísticas (API, contratos, tela), agrupamento do "Outro" | Implementada na API; tela do app pendente   |
| 3   | [Visão geral e matchups por jogo](#3-visão-geral-e-matchups-por-jogo) | Estatísticas (API, contratos, tela)                         | Implementada na API; tela do app pendente   |

Ao implementar, atualizar o status aqui, o [modelo-de-dados.md](modelo-de-dados.md) e o [api-rotas.md](api-rotas.md).

---

## 1. Registro da partida jogo a jogo

### O que era

A partida era registrada de uma vez, já com o oponente e todos os jogos. O `PATCH /matches/:id` substituía a série inteira, apagando e recriando os jogos (seções 3.4, 4 e 5 do documento).

### O que passa a ser

O registro acompanha a partida enquanto ela acontece:

1. **Criar a partida.** O usuário informa o deck, o contexto, o formato (MD1 ou MD3) e, se quiser, notas. O oponente é **opcional**: no começo da rodada o usuário pode ainda não saber qual deck o adversário joga. A data vale "agora" se não vier.
2. **Adicionar os jogos um a um.** Cada jogo registrado ou corrigido atualiza o jogo e recalcula a partida.
3. **Completar ou corrigir a partida depois.** O deck usado, o oponente, as notas e o tempo esgotado podem ser preenchidos ou trocados a qualquer momento.

### Regras

**Oponente**

- O oponente é opcional na criação e continua opcional até o fim: **uma partida pode terminar sem oponente informado**.
- O nome livre (`opponentCustomName`) só vale com o arquétipo "Outro", como antes.
- O oponente pode ser trocado ou apagado (voltar a "não informado") a qualquer momento.

**Deck usado**

- O deck da partida pode ser trocado depois de criada, por exemplo para corrigir um deck escolhido errado.
- O deck novo segue as regras da criação: precisa ser do usuário, não pode estar excluído nem arquivado. Partida antiga de deck arquivado continua válida enquanto o deck não for trocado.
- Trocar o deck não mexe nos jogos nem no resultado; a partida passa a contar no resumo e nas estatísticas do deck novo.

**Andamento e resultado**

- O resultado da partida passa a poder ficar vazio. **Resultado vazio = partida em andamento.** Não existe um campo de status separado.
- A API recalcula o resultado a cada mudança nos jogos ou no tempo esgotado, com as regras de série que já existem em `contracts`:
  - a série acabou (MD1 com o jogo registrado; MD3 com alguém em 2 vitórias ou no 3º jogo) ou terminou por tempo esgotado: grava o resultado;
  - senão: grava vazio.
- **Partida abandonada em andamento** (sem jogos, ou parada em 1-1) **fica no histórico como "em andamento"** até o usuário excluir. Não há encerramento automático.

**Jogos**

- O número do jogo (1, 2 ou 3) é definido pela API, na ordem em que os jogos são adicionados.
- Não se adiciona jogo numa série que já acabou.
- **Só o último jogo pode ser alterado ou excluído.** Isso evita buracos na sequência e evita que corrigir um jogo do meio torne inválidos os jogos seguintes. Para corrigir um jogo anterior, o usuário exclui os jogos depois dele e registra de novo.
- Excluir o último jogo recalcula a partida, e ela pode voltar a ficar em andamento.

**Tempo esgotado e formato**

- As regras de tempo esgotado não mudam:
  - em MD1, o jogo fica como empate;
  - em MD3, só vale se ninguém chegou a 2 vitórias.
- Marcar tempo esgotado exige ao menos 1 jogo.
- Trocar o formato de uma partida que já tem jogos revalida a série. Por exemplo, uma MD3 com 2 jogos não pode virar MD1.
- Desligar o tempo esgotado reabre a partida se a série ainda não tiver acabado.
- **Não se exclui jogo de partida marcada com tempo esgotado.** O usuário desmarca o tempo esgotado antes; assim a exclusão nunca deixa um tempo esgotado sem jogos nem muda o resultado de forma escondida.

**Erros**

- Toda operação que quebraria a série (jogo depois do fim, alterar um jogo que não é o último, trocar o formato para um inválido) responde `VALIDATION_ERROR` com `details` apontando o campo.

### Banco de dados

| Campo                       | Antes       | Depois                                   |
| --------------------------- | ----------- | ---------------------------------------- |
| `Match.opponentArchetypeId` | obrigatório | opcional (null = oponente não informado) |
| `Match.result`              | obrigatório | opcional (null = partida em andamento)   |

O `Game` não muda. A relação Match → Game passa de "1 a 3" para "0 a 3" jogos. É preciso uma migration.

### Rotas

Substituem as rotas de partidas da seção 5 do documento.

| Método | Rota                        | O que faz                                                                                                            |
| ------ | --------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| GET    | `/matches`                  | Histórico paginado (`page`, `limit`, `inc_total`), mais recente primeiro, com filtros por deck, oponente e contexto  |
| GET    | `/matches/:id`              | Detalhe com os jogos                                                                                                 |
| POST   | `/matches`                  | Cria a partida sem jogos; oponente opcional                                                                          |
| PATCH  | `/matches/:id`              | Altera só os campos enviados (deck, oponente, notas, data, contexto, formato, tempo esgotado); recalcula o resultado |
| DELETE | `/matches/:id`              | Exclui a partida (soft delete)                                                                                       |
| POST   | `/matches/:id/games`        | Adiciona o próximo jogo                                                                                              |
| PATCH  | `/matches/:id/games/:index` | Altera o resultado ou quem começou, **só no último jogo**                                                            |
| DELETE | `/matches/:id/games/:index` | Exclui **só o último jogo**                                                                                          |

- Toda rota de jogo grava o jogo e recalcula a partida numa transação só.
- Toda rota de jogo **devolve a partida inteira**, para o app atualizar a tela com uma resposta.

### Contratos (`packages/contracts`)

- `MatchInput`, que hoje exige oponente e de 1 a 3 jogos, se divide em:
  - entrada de criação, sem jogos e com oponente opcional;
  - entrada de alteração parcial, que inclui o deck.
- `GameInput` passa a ser o corpo das rotas de jogo.
- `Match.result` e `Match.opponentArchetype` passam a aceitar `null` na resposta.
- As regras de série deixam de validar "1 a 3 jogos" na entrada e passam a validar cada operação:
  - pode adicionar um jogo?
  - o tempo esgotado é válido?
  - o formato novo é válido?

### Efeitos em outras partes

- **Resumo V-D-E do deck** e **estatísticas** (visão geral, matchups e quem começa) contam só partidas **com resultado**.
- **Matchups** e **mais enfrentados** ignoram partidas sem oponente. Uma partida terminada sem oponente entra no V-D-E do deck, mas não em nenhum matchup.
- **Quem começa** usa os jogos de qualquer partida, com resultado ou em andamento, mesmo sem oponente (ajustado pela alteração 3).
- **Histórico:** a partida em andamento aparece com um selo "em andamento" no lugar do resultado. Sem oponente, mostra "Oponente não informado".
- **Tela de registro:** o modal único, com os cartões de jogo, passa a criar a partida primeiro e a salvar cada jogo ao preencher o cartão.

---

## 2. Estatísticas em três rotas

### O que era

Uma rota só, `GET /stats`, devolvia a visão geral, os matchups e quem começa numa resposta (seção 5 do documento).

### O que passa a ser

Cada relatório tem a sua rota, com os mesmos filtros:

| Método | Rota                | O que devolve                                                        |
| ------ | ------------------- | -------------------------------------------------------------------- |
| GET    | `/stats/overview`   | Total de partidas, V-D-E e taxa de vitória                           |
| GET    | `/stats/matchups`   | V-D-E, taxa de vitória e n por arquétipo do oponente                 |
| GET    | `/stats/turn-order` | Taxa de vitória por jogo quando eu começo e quando o oponente começa |

**Por quê:** cada relatório pode ser removido, mudado de tela ou reaproveitado em outra tela sem mexer nos outros.

### Regras

- As três rotas aceitam os mesmos filtros (deck, escopo, período, incluir arquivados) e aplicam a mesma base: partidas do usuário, não excluídas e com resultado.
- As regras de cada relatório não mudam (veja os efeitos da alteração 1 sobre partidas sem resultado e sem oponente).
- A aba Estatísticas chama as três rotas em paralelo, com os mesmos filtros.
- **Filtro por deck arquivado:** a API aceita qualquer deck do usuário, arquivado ou não; com `deckId`, as partidas desse deck entram mesmo sem `includeArchived`. O `includeArchived` só vale sem `deckId` (todos os decks). No app, o filtro de deck da aba Estatísticas lista só os decks ativos.
- `GET /stats/matchups` é paginado como as outras listagens (`page`, `limit`, `inc_total`), ordenado por n decrescente com desempate pelo id do arquétipo (estável, mas não alfabético). Com `inc_total=true`, o total é a quantidade de arquétipos enfrentados com os filtros.

**"Outro" é um matchup só**

- Todas as partidas contra o arquétipo "Outro" formam **uma linha só** nos matchups, qualquer que seja o nome livre digitado. O documento agrupava o "Outro" pelo nome livre normalizado; isso deixa de valer.
- O nome livre (`opponentCustomName`) continua sendo gravado na partida e mostrado no histórico e no detalhe. Ele é a matéria-prima da curadoria: os nomes mais digitados viram arquétipos novos no catálogo, e o script de mesclagem atualiza as partidas antigas para apontar para eles. Depois da mesclagem, essas partidas saem da linha "Outro" e passam a contar no arquétipo novo.

### Contratos (`packages/contracts`)

- `StatsQuery` continua sendo a query da visão geral e de quem começa; os matchups usam `StatsMatchupsQuery` (`StatsQuery` mais a paginação).
- `StatsResponse` se divide em uma resposta por rota: `StatsOverviewResponse`, `StatsMatchupsResponse` (página no formato de toda listagem) e `StatsTurnOrderResponse`.
- A linha de matchup perde o campo `customName`: cada linha é um arquétipo.

---

## 3. Visão geral e matchups por jogo

### O que era

A visão geral e os matchups contavam só partidas (séries): uma MD3 vencida por 2-1 conta 1 vitória.

### O que passa a ser

`GET /stats/overview` e `GET /stats/matchups` aceitam o parâmetro `unit`:

- `MATCH` (padrão): conta partidas, como antes.
- `GAME`: conta jogos. Uma MD3 vencida por 2-1 conta 2 vitórias e 1 derrota.

**Por quê um parâmetro e não rotas novas:** é o mesmo relatório com outra unidade de contagem: mesma resposta, mesmos filtros, mesma ordenação. No app vira uma chave "por partida / por jogo" na mesma tela.

### Regras

- **Por jogo, contam os jogos de qualquer partida**, com resultado ou em andamento: o jogo já aconteceu mesmo que a série não tenha acabado.
- Os filtros (deck, escopo, período, incluir arquivados) valem igual; partidas excluídas ficam de fora.
- Cada jogo conta como foi registrado, inclusive com tempo esgotado: uma MD3 em 1-0 com tempo esgotado conta 1 vitória de jogo.
- Matchups por jogo ignoram os jogos de partidas sem oponente; "Outro" continua uma linha só.
- O selo "poucos dados" usa o mesmo limite (menos de 5), aplicado ao número de jogos.
- A resposta não muda: `total` passa a contar jogos quando `unit=GAME`.
- **"Quem começa" passa a contar todos os jogos**, também os de partidas em andamento, alinhado ao `unit=GAME`. Antes contava só os jogos de partidas com resultado. Jogos com "não sei" continuam de fora.

### Contratos (`packages/contracts`)

- Novo enum `StatsUnit` (`MATCH`, `GAME`).
- `StatsOverviewQuery` (`StatsQuery` + `unit`) e `StatsMatchupsQuery` ganha `unit`. As respostas não mudam.
