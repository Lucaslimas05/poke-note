# Guia de design — Diário de partidas Pokémon TCG

Dec 3, 2026 · @Lucas

## Visão geral

O app usa dois temas com a mesma tipografia (Rajdhani + Inter) e a mesma estrutura de componentes: **Arena noturna** (escuro, padrão) e **Fichário de colecionador** (claro). Este guia reúne os tokens para gerar mockups consistentes entre os dois.

| Tema | Modo | Conceito | Sensação |
| --- | --- | --- | --- |
| Arena noturna | Escuro (padrão) | Placar de torneio, transmissão de campeonato | Competitivo, focado, noturno |
| Fichário de colecionador | Claro | Papel, fichário de cartas, detalhe em foil dourado | Diário, anotação de treino, acolhedor |

Regra de ouro: os dois temas compartilham nomes de tokens. Um mockup feito no tema escuro deve virar o claro só trocando os valores, sem mudar layout ou componentes.

## Tipografia

**Rajdhani** é a voz competitiva: títulos, placares, números de destaque e rótulos curtos. **Inter** cuida de todo o texto de leitura, formulários e listas. As duas são gratuitas no Google Fonts.

| Estilo | Fonte | Peso | Tamanho / altura de linha (pt) | Uso |
| --- | --- | --- | --- | --- |
| Display | Rajdhani | SemiBold 600 | 40 / 44 | Placar grande na tela da partida (ex.: 2–1) |
| Título 1 | Rajdhani | SemiBold 600 | 28 / 32 | Título de tela |
| Título 2 | Rajdhani | SemiBold 600 | 22 / 26 | Título de seção, nome do torneio |
| Título 3 | Rajdhani | Medium 500 | 18 / 22 | Título de card, rodada |
| Rótulo / overline | Rajdhani | SemiBold 600, CAIXA ALTA, espaçamento +0,5 | 13 / 16 | "RODADA 4 · SUÍÇO", rótulos de abas e chips |
| Corpo | Inter | Regular 400 | 15 / 22 | Texto padrão, descrições, anotações |
| Corpo forte | Inter | Medium 500 | 15 / 22 | Nome do deck, nome do oponente |
| Legenda | Inter | Regular 400 | 13 / 18 | Datas, metadados, textos de apoio |
| Botão | Inter | SemiBold 600 | 15 / 20 | Texto de botões |
| Micro | Inter | Medium 500 | 11 / 14 | Badges, contadores (tamanho mínimo) |

**Regras de uso**

- No máximo dois pesos por tela em cada fonte.
- Números em listas e estatísticas usam algarismos tabulares: no React Native, `fontVariant: ['tabular-nums']` com Inter. Rajdhani já tem números de largura estável nos pesos 500 e 600.
- Rajdhani nunca em parágrafos longos: ela é condensada e cansa na leitura.
- Caixa alta só em rótulos curtos de Rajdhani (até \~3 palavras).
- Arquivos a incluir: Rajdhani 500 e 600; Inter 400, 500 e 600. Em Expo, use `@expo-google-fonts/rajdhani` e `@expo-google-fonts/inter`.

## Tema escuro — Arena noturna

Fundo azul-noite com amarelo elétrico como única cor de ação; o azul fica para informação e seleção. É o tema padrão do app.

| Token | Hex | Uso |
| --- | --- | --- |
| `bg` | #0E1220 | Fundo das telas |
| `surface` | #1A2036 | Cards, listas, bottom sheets |
| `surface-raised` | #242B45 | Inputs, card selecionado, modais |
| `border` | #2E3654 | Divisores e contornos de 1 px |
| `text-primary` | #E8EAF2 | Títulos e texto principal |
| `text-secondary` | #9AA3BD | Texto de apoio, metadados |
| `text-muted` | #6B7493 | Placeholders, ícones inativos (não usar em texto essencial) |
| `primary` | #FFCC00 | Botão principal, FAB "Nova partida", aba ativa, placar |
| `primary-pressed` | #E6B800 | Estado pressionado do primário |
| `on-primary` | #0E1220 | Texto e ícone sobre o primário |
| `secondary` | #3B6EF5 | Links, filtros ativos, foco, gráficos |
| `on-secondary` | #FFFFFF | Texto sobre o secundário |
| `highlight` | #FFCC00 | Sequência de vitórias, conquistas |
| `overlay` | #0E1220 a 70% | Fundo atrás de modais |

Notas:

- O amarelo aparece pouco por tela: um botão principal e o placar. Se tudo for amarelo, nada se destaca.
- Texto sobre amarelo é sempre `on-primary` (azul-noite), nunca branco.

## Tema claro — Fichário de colecionador

Fundo creme de papel, cards brancos, vermelho como cor de ação e azul-marinho para títulos e informação. O dourado é só detalhe, como o foil de uma carta rara.

| Token | Hex | Uso |
| --- | --- | --- |
| `bg` | #F6F2E9 | Fundo das telas (papel) |
| `surface` | #FFFFFF | Cards, listas, bottom sheets |
| `surface-raised` | #FBF8F2 | Inputs, card selecionado |
| `border` | #E6DFCF | Divisores e contornos de 1 px |
| `text-primary` | #1F1F24 | Texto principal |
| `text-secondary` | #5B5A63 | Texto de apoio, metadados |
| `text-muted` | #8A8790 | Placeholders, ícones inativos (não usar em texto essencial) |
| `primary` | #D62839 | Botão principal, FAB "Nova partida", aba ativa |
| `primary-pressed` | #B51F2F | Estado pressionado do primário |
| `on-primary` | #FFFFFF | Texto e ícone sobre o primário |
| `secondary` | #1D3E6E | Títulos em Rajdhani, links, filtros ativos, gráficos |
| `on-secondary` | #FFFFFF | Texto sobre o secundário |
| `highlight` | #C9A227 | Selo de conquista, borda "foil", ícone de troféu |
| `overlay` | #1F1F24 a 50% | Fundo atrás de modais |

Notas:

- O dourado `highlight` tem contraste baixo sobre branco: use só em ícones, bordas e selos, nunca em texto.
- No tema claro, títulos e placares em Rajdhani usam `secondary` (marinho). O vermelho fica reservado para ações.
- Os nomes de token são os mesmos do tema escuro. Só os valores mudam.

## Cores de resultado

Vitória, derrota e empate têm cores próprias e aparecem sempre com ícone e letra (V / D / E). Assim continuam legíveis para quem tem daltonismo e não se confundem com o vermelho de ação do tema claro.

| Token | Escuro: cor / fundo do chip / texto | Claro: cor / fundo do chip / texto | Ícone |
| --- | --- | --- | --- |
| `result-win` | #2BC275 / #123326 / #7EE2AE | #1F9D5C / #DDF3E6 / #0F5C36 | Troféu ou check |
| `result-loss` | #F0565C / #3A1A22 / #FF9EA2 | #C42B3A / #FBE1E3 / #7A1522 | X |
| `result-draw` | #8A93AD / #262D45 / #C3C9DA | #8A8790 / #ECEAE4 / #45434A | Sinal de igual |

Como aplicar:

- **Chip de resultado** nos cards de partida: fundo do chip + texto do chip + ícone + letra, em Rajdhani 13 pt caixa alta ("V", "D", "E" ou "VITÓRIA").
- **Faixa lateral** de 4 px na borda esquerda do card de partida, usando a cor principal do resultado.
- **Placar** (ex.: 2–1) fica sempre em `primary` no escuro e em `secondary` no claro, e não na cor do resultado. O chip já informa quem venceu.
- **Gráficos** de taxa de vitória: `result-win` para vitórias e `result-loss` para derrotas; o empate fica em cinza.

## Espaçamento, raios e componentes

Todo espaçamento segue uma grade de 4 pt; a margem lateral das telas é de 16 pt.

| Token | Valor | Uso |
| --- | --- | --- |
| `space-xs` | 4 pt | Ícone e texto lado a lado |
| `space-sm` | 8 pt | Entre elementos de um card |
| `space-md` | 12 pt | Padding interno de chips e inputs |
| `space-lg` | 16 pt | Margem da tela, padding de card |
| `space-xl` | 24 pt | Entre seções |
| `radius-sm` | 6 pt | Chips, badges |
| `radius-md` | 10 pt | Botões, inputs |
| `radius-lg` | 14 pt | Cards, bottom sheets |
| `radius-full` | 999 | FAB, avatar, chip pílula |

| Componente | Especificação |
| --- | --- |
| Botão principal | Altura 48 pt, `radius-md`, fundo `primary`, texto `on-primary` em Inter 600 15 pt |
| Botão secundário | Altura 48 pt, contorno 1 pt `border`, texto `text-primary` |
| FAB "Nova partida" | 56 pt, `radius-full`, `primary`, ícone de "+" 24 pt |
| Card de partida | Fundo `surface`, `radius-lg`, padding 16 pt, faixa de resultado de 4 pt à esquerda; linha 1: rótulo Rajdhani (evento · rodada) + placar; linha 2: "Seu deck vs deck do oponente" em Inter; linha 3: data em legenda |
| Input | Altura 48 pt, fundo `surface-raised`, contorno `border`, foco com 2 pt `secondary` |
| Chip de filtro | Altura 32 pt, `radius-full`; inativo: contorno `border`; ativo: fundo `secondary` e texto `on-secondary` |
| Card de estatística | Fundo `surface`, número em Rajdhani 600 28 pt, rótulo em legenda Inter |
| Tab bar | Fundo `surface`, ícone 24 pt, rótulo Inter 500 11 pt; ativo em `primary` (escuro) ou `secondary` (claro) |
| Ícones | Traço (outline) de 1,5–2 pt, 24 pt; sugestão: Lucide ou Phosphor |

Sombras: no tema escuro, use elevação por cor (`surface` → `surface-raised`), sem sombra. No claro, uma sombra suave em cards (y 2, blur 8, preto a 6%).

Checklist antes de aprovar uma tela:

- [ ] Usa só tokens deste guia, sem cores soltas
- [ ] Uma única ação principal na cor `primary`
- [ ] Rajdhani só em títulos, placares e rótulos; texto corrido em Inter
- [ ] Resultado com cor + ícone + letra
- [ ] Texto essencial com contraste de pelo menos 4,5:1 (nada de `text-muted` ou dourado em texto)
- [ ] A mesma tela funciona nos dois temas só trocando os valores
- [ ] Nenhum elemento visual oficial da marca Pokémon
