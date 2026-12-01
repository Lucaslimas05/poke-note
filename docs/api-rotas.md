# API — Rotas

Referência das rotas da API para quem consome (app mobile, testes no Bruno/Insomnia). Atualizada a cada rota criada ou alterada.

- **URL base (dev):** `http://localhost:3333`
- **Formato:** JSON em todas as requisições e respostas (`Content-Type: application/json`).
- **Datas:** strings ISO 8601 com fuso (`2026-12-08T15:37:51.000Z`).
- **Schemas:** os formatos de entrada e saída vêm de `@pokenote/contracts`. No app, importe os schemas e os tipos de lá em vez de redeclarar.

## Sumário

| Módulo              | Método | Rota             | Auth |
| ------------------- | ------ | ---------------- | ---- |
| [Auth](#auth)       | POST   | `/auth/register` | Não  |
| [Auth](#auth)       | POST   | `/auth/login`    | Não  |
| [Usuário](#usuário) | GET    | `/me`            | Sim  |
| [Usuário](#usuário) | DELETE | `/me`            | Sim  |

## Convenções

### Autenticação

Rotas com **Auth: Sim** exigem o token devolvido no cadastro ou no login:

```
Authorization: Bearer <token>
```

- O token vale **7 dias**.
- **Renovação automática:** se o token tiver mais de 24 horas, a resposta traz um token novo no header `x-renewed-token`. O app deve ler esse header em **toda** resposta e substituir o token salvo. Não há rota de refresh.
- Qualquer `401` fora de `/auth/login` significa sessão inválida (token ausente, expirado, adulterado, ou conta excluída): o app limpa o token e volta para o login.

```ts
const res = await fetch(`${API_URL}/me`, { headers: { Authorization: `Bearer ${token}` } });
const renewed = res.headers.get('x-renewed-token');
if (renewed) await saveToken(renewed);
```

### Erros

Todo erro tem o mesmo formato:

```json
{ "code": "VALIDATION_ERROR", "message": "Dados inválidos", "details": [] }
```

`details` só aparece em alguns erros (validação, por exemplo).

| `code`                | Status | Quando                                                      |
| --------------------- | ------ | ----------------------------------------------------------- |
| `VALIDATION_ERROR`    | 400    | Body, query ou params inválidos. `details` lista os campos. |
| `INVALID_CREDENTIALS` | 401    | Login com e-mail ou senha errados.                          |
| `UNAUTHORIZED`        | 401    | Token ausente, expirado, inválido ou derrubado.             |
| `NOT_FOUND`           | 404    | Recurso não existe ou é de outro usuário.                   |
| `EMAIL_TAKEN`         | 409    | E-mail já usado por uma conta ativa.                        |
| `INTERNAL`            | 500    | Erro inesperado no servidor.                                |

Exemplo de `VALIDATION_ERROR`:

```json
{
  "code": "VALIDATION_ERROR",
  "message": "Dados inválidos",
  "details": [
    { "path": "/displayName", "message": "Mínimo de 2 caracteres" },
    { "path": "/email", "message": "E-mail inválido" },
    { "path": "/password", "message": "Mínimo de 8 caracteres" }
  ]
}
```

`path` aponta o campo com problema; use para mostrar o erro embaixo do input certo.

---

## Auth

### POST `/auth/register`

Cria a conta e já devolve a sessão.

- **Auth:** não
- **Schemas:** body `RegisterInput` · resposta `AuthResponse`

| Campo         | Tipo   | Regras                                                 |
| ------------- | ------ | ------------------------------------------------------ |
| `displayName` | string | 2 a 30 caracteres, sem espaços nas pontas              |
| `email`       | string | e-mail válido; a API salva sem espaços e em minúsculas |
| `password`    | string | 8 a 72 caracteres                                      |

**Requisição**

```json
{
  "displayName": "Lucas",
  "email": "lucas@exemplo.com",
  "password": "minhasenha123"
}
```

**Resposta `201`**

```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "expiresAt": "2026-12-08T15:37:51.000Z",
  "user": {
    "id": "6421e32e-9d47-4e30-960a-f0b48bfb3575",
    "displayName": "Lucas",
    "email": "lucas@exemplo.com"
  }
}
```

**Erros:** `400 VALIDATION_ERROR` · `409 EMAIL_TAKEN`

### POST `/auth/login`

- **Auth:** não
- **Schemas:** body `LoginInput` · resposta `AuthResponse`

**Requisição**

```json
{
  "email": "lucas@exemplo.com",
  "password": "minhasenha123"
}
```

**Resposta `200`:** mesmo formato do cadastro (`token`, `expiresAt`, `user`).

**Erros:** `400 VALIDATION_ERROR` · `401 INVALID_CREDENTIALS`

A mensagem é a mesma para e-mail inexistente e senha errada (`"E-mail ou senha inválidos"`); não tente distinguir os dois no app.

---

## Usuário

### GET `/me`

Dados do usuário logado. Use ao abrir o app para validar o token salvo: `200` entra direto, `401` vai para o login.

- **Auth:** sim
- **Schemas:** resposta `PublicUser`

**Requisição:** sem body.

**Resposta `200`**

```json
{
  "id": "6421e32e-9d47-4e30-960a-f0b48bfb3575",
  "displayName": "Lucas",
  "email": "lucas@exemplo.com"
}
```

**Erros:** `401 UNAUTHORIZED`

### DELETE `/me`

Exclui a conta, os decks e as partidas do usuário. Todos os tokens da conta param de funcionar na hora, e o e-mail fica livre para um novo cadastro.

- **Auth:** sim

**Requisição:** sem body.

**Resposta `204`:** sem body. Depois dela, o app limpa o token e volta para o login.

**Erros:** `401 UNAUTHORIZED`
