# Modelo de dados

Entidades e relacionamentos do pokeNote (seção 4 do documento do MVP). Todas as chaves são UUID. O diagrama é renderizado pelo GitHub (Mermaid).

```mermaid
erDiagram
    User ||--o{ Deck : "possui"
    User ||--o{ Match : "registra"
    Archetype ||--o{ Deck : "arquétipo do deck"
    Archetype ||--o{ Match : "arquétipo do oponente"
    Deck ||--o{ Match : "jogado em"
    Match ||--o{ Game : "tem 0 a 3"

    User {
        uuid id PK
        String displayName "2 a 30 caracteres"
        String email UK "salvo em minúsculas"
        String passwordHash "argon2"
        Int tokenVersion "incrementar revoga os tokens"
        DateTime createdAt
        DateTime updatedAt
        DateTime deletedAt "soft delete, null = ativa"
    }

    Archetype {
        uuid id PK
        String slug UK "outro = arquétipo livre"
        String name
        String[] aliases "busca no seletor"
        String[] iconNames
        String externalSource "LIMITLESS, opcional"
        String externalId "ID no Limitless TCG, opcional"
        Boolean active "nunca apagado, só desativado"
        Int sortOrder
        DateTime updatedAt
    }

    Deck {
        uuid id PK
        uuid userId FK
        uuid archetypeId FK
        String name "até 40 caracteres"
        String listText "opcional, até 5000"
        DateTime archivedAt "null = não arquivado"
        Boolean isActive "deck selecionado, no máximo um por usuário"
        DateTime createdAt
        DateTime updatedAt
        DateTime deletedAt "soft delete, null = existe"
    }

    Match {
        uuid id PK
        uuid userId FK
        uuid deckId FK
        uuid opponentArchetypeId FK "opcional, null = não informado"
        String opponentCustomName "só com Outro, até 40"
        MatchContext context "onde foi jogada"
        Int bestOf "1 ou 3"
        Boolean endedOnTime "rodada acabou no tempo; encerra a partida"
        GameResult result "calculado pela API, null = em andamento"
        String notes "opcional, até 1000"
        DateTime playedAt "nunca no futuro"
        DateTime createdAt
        DateTime updatedAt
        DateTime deletedAt "soft delete, null = existe"
    }

    Game {
        uuid id PK
        uuid matchId FK
        Int index "1, 2 ou 3"
        GameResult result
        WentFirst wentFirst "padrão UNKNOWN"
    }
```

## Relacionamentos

User, Deck e Match usam **soft delete**: excluir grava `deletedAt` e nada sai do banco. O `Cascade` das chaves estrangeiras só age numa limpeza física manual.

| De        | Para  | Cardinalidade | Ao excluir o pai | Observação                                    |
| --------- | ----- | ------------- | ---------------- | --------------------------------------------- |
| User      | Deck  | 1 : N         | Cascade          | Excluir a conta é soft delete do usuário      |
| User      | Match | 1 : N         | Cascade          | Toda consulta filtra por `userId`             |
| Deck      | Match | 1 : N         | Cascade          | Excluir o deck faz soft delete das partidas   |
| Archetype | Deck  | 1 : N         | Restrito         | Arquétipo nunca é apagado                     |
| Archetype | Match | 0..1 : N      | Restrito         | `OpponentArchetype`; oponente opcional        |
| Match     | Game  | 1 : 0..3      | Cascade          | Jogos entram um a um; só o último muda ou sai |

## Restrições e índices

- `User.email` único só entre contas ativas (índice parcial `WHERE "deletedAt" IS NULL`).
- `Archetype.slug` único; `(externalSource, externalId)` único.
- `Game (matchId, index)` único.
- `Deck.userId` único entre os decks com `isActive = true` (índice parcial `Deck_userId_active_key`, `WHERE "isActive" = true`): no máximo um deck ativo por usuário. O deck ativo nunca está arquivado nem excluído: arquivar ou excluir desmarca `isActive`.
- `Deck (userId, deletedAt, archivedAt)`: lista de decks não arquivados ou arquivados.
- `Match (userId, deletedAt, playedAt)`: histórico paginado, mais recente primeiro.
- `Match (userId, opponentArchetypeId)`: os arquétipos mais enfrentados.
- Índices nas chaves estrangeiras (`Deck.archetypeId`, `Match.deckId`, `Match.opponentArchetypeId`).
- `Match (userId, deckId, opponentArchetypeId)`: estatísticas de matchup.

## Enums

| Enum           | Valores                                                                           |
| -------------- | --------------------------------------------------------------------------------- |
| `MatchContext` | `TRAINING`, `LOCAL_LEAGUE`, `LEAGUE_CHALLENGE`, `LEAGUE_CUP`, `REGIONAL`, `OTHER` |
| `GameResult`   | `WIN`, `LOSS`, `TIE` (jogo só `WIN` ou `LOSS`)                                    |
| `WentFirst`    | `ME`, `OPPONENT`, `UNKNOWN`                                                       |

## Entidades x contratos (`packages/contracts`)

| Entidade  | Entrada (app → API)                                      | Saída (API → app)                                                                                      |
| --------- | -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| User      | `RegisterInput`, `LoginInput`                            | `PublicUser`, `AuthResponse`                                                                           |
| Archetype | —                                                        | `ArchetypeRef`, `Archetype`, `ArchetypeListResponse`                                                   |
| Deck      | `DeckInput`, `DeckUpdateInput`, `DeckListQuery`          | `Deck` (com `summary`), `DeckListResponse`                                                             |
| Match     | `MatchCreateInput`, `MatchUpdateInput`, `MatchListQuery` | `Match`, `MatchListResponse`                                                                           |
| Game      | `GameInput`, `GameUpdateInput`, `GameParams`             | `Game` (dentro de `Match.games`)                                                                       |
| —         | `StatsQuery`                                             | `StatsOverviewResponse`, `StatsMatchupsResponse`, `StatsTurnOrderResponse` (agregados de Match e Game) |

Campos que **não** saem da API: `User.passwordHash`, `User.tokenVersion` e `deletedAt`. `Match.result` nunca entra pela API: é sempre calculado por `computeSeriesResult`.
