# Modelo de dados

Entidades e relacionamentos do pokeNote (seção 4 do documento do MVP). Todas as chaves são UUID. O diagrama é renderizado pelo GitHub (Mermaid).

```mermaid
erDiagram
    User ||--o{ Deck : "possui"
    User ||--o{ Match : "registra"
    Archetype ||--o{ Deck : "arquétipo do deck"
    Archetype ||--o{ Match : "arquétipo do oponente"
    Deck ||--o{ Match : "jogado em"
    Match ||--|{ Game : "tem 1 a 3"

    User {
        uuid id PK
        String displayName "2 a 30 caracteres"
        String email UK "salvo em minúsculas"
        String passwordHash "argon2"
        Int tokenVersion "incrementar revoga os tokens"
        DateTime createdAt
        DateTime updatedAt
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
        DateTime archivedAt "null = ativo"
        DateTime createdAt
        DateTime updatedAt
    }

    Match {
        uuid id PK
        uuid userId FK
        uuid deckId FK
        uuid opponentArchetypeId FK
        String opponentCustomName "só com Outro, até 40"
        MatchContext context "onde foi jogada"
        Int bestOf "1 ou 3"
        Boolean endedOnTime "rodada acabou no tempo"
        GameResult result "calculado pela API"
        String notes "opcional, até 1000"
        DateTime playedAt "nunca no futuro"
        DateTime createdAt
        DateTime updatedAt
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

| De        | Para  | Cardinalidade | Ao excluir o pai | Observação                                     |
| --------- | ----- | ------------- | ---------------- | ---------------------------------------------- |
| User      | Deck  | 1 : N         | Cascade          | Excluir a conta apaga tudo                     |
| User      | Match | 1 : N         | Cascade          | Toda consulta filtra por `userId`              |
| Deck      | Match | 1 : N         | Cascade          | Excluir o deck apaga as partidas dele          |
| Archetype | Deck  | 1 : N         | Restrito         | Arquétipo nunca é apagado                      |
| Archetype | Match | 1 : N         | Restrito         | Relação `OpponentArchetype`                    |
| Match     | Game  | 1 : 1..3      | Cascade          | `PATCH` apaga e recria os jogos numa transação |

## Restrições e índices

- `User.email` único.
- `Archetype.slug` único; `(externalSource, externalId)` único.
- `Game (matchId, index)` único.
- `Deck (userId, archivedAt)`: lista de decks ativos ou arquivados.
- `Match (userId, playedAt)`: histórico paginado, mais recente primeiro.
- `Match (userId, deckId, opponentArchetypeId)`: estatísticas de matchup.

## Enums

| Enum           | Valores                                                                           |
| -------------- | --------------------------------------------------------------------------------- |
| `MatchContext` | `TRAINING`, `LOCAL_LEAGUE`, `LEAGUE_CHALLENGE`, `LEAGUE_CUP`, `REGIONAL`, `OTHER` |
| `GameResult`   | `WIN`, `LOSS`, `TIE`                                                              |
| `WentFirst`    | `ME`, `OPPONENT`, `UNKNOWN`                                                       |

## Entidades x contratos (`packages/contracts`)

| Entidade  | Entrada (app → API)                             | Saída (API → app)                                    |
| --------- | ----------------------------------------------- | ---------------------------------------------------- |
| User      | `RegisterInput`, `LoginInput`                   | `PublicUser`, `AuthResponse`                         |
| Archetype | —                                               | `ArchetypeRef`, `Archetype`, `ArchetypeListResponse` |
| Deck      | `DeckInput`, `DeckUpdateInput`, `DeckListQuery` | `Deck` (com `summary`), `DeckListResponse`           |
| Match     | `MatchInput`, `MatchListQuery`                  | `Match`, `MatchListResponse`                         |
| Game      | `GameInput` (dentro de `MatchInput.games`)      | `Game` (dentro de `Match.games`)                     |
| —         | `StatsQuery`                                    | `StatsResponse` (agregado de Match e Game)           |

Campos que **não** saem da API: `User.passwordHash` e `User.tokenVersion`. `Match.result` nunca entra pela API: é sempre calculado por `computeSeriesResult`.
