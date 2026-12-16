# pokeNote: app

App do diário de partidas de TCG, em Expo (development build, não roda no Expo Go) com Expo Router e NativeWind.

## Rodar

Na raiz do monorepo:

```bash
pnpm install
cp apps/mobile/.env.example apps/mobile/.env   # endereço da API; em aparelho físico, usar o IP do computador
pnpm db:up && pnpm dev:api                     # API local, em outro terminal
pnpm app:android   # compila e instala a development build (1ª vez e ao mudar libs nativas)
pnpm dev:app       # só o Metro, com a build já instalada
```

## Pastas

| Pasta            | O que é                                           |
| ---------------- | ------------------------------------------------- |
| `src/app`        | Rotas do Expo Router                              |
| `src/screens`    | Uma pasta por tela                                |
| `src/api`        | Cliente HTTP e hooks do TanStack Query            |
| `src/store`      | Sessão                                            |
| `src/components` | Componentes compartilhados                        |
| `src/constants`  | Paletas dos temas claro e escuro                  |
| `src/hooks`      | Hooks                                             |
| `src/global.css` | Tokens do guia de design como classes do Tailwind |

`android/` e `ios/` são geradas pelo Expo: não editar à mão. Convenções de estilo em [CLAUDE.md](CLAUDE.md).
