# pokeNote: app

App do diário de partidas de TCG, em Expo (development build, não roda no Expo Go) com Expo Router e NativeWind.

## Rodar

Na raiz do monorepo:

```bash
pnpm install
pnpm app:android   # compila e instala a development build (1ª vez e ao mudar libs nativas)
pnpm dev:app       # só o Metro, com a build já instalada
```

## Pastas

| Pasta            | O que é                                           |
| ---------------- | ------------------------------------------------- |
| `src/app`        | Rotas do Expo Router                              |
| `src/components` | Componentes compartilhados                        |
| `src/constants`  | Paletas dos temas claro e escuro                  |
| `src/hooks`      | Hooks                                             |
| `src/global.css` | Tokens do guia de design como classes do Tailwind |

`android/` e `ios/` são geradas pelo Expo: não editar à mão. Convenções de estilo em [CLAUDE.md](CLAUDE.md).
