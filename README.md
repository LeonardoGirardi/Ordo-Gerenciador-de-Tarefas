# Ordo — Gerenciador de Tarefas

Task manager with a kanban board and a calendar view. Angular front end, Node/Express
REST API, PostgreSQL, fully containerised.

![Angular](https://img.shields.io/badge/Angular-19-dd0031)
![Node](https://img.shields.io/badge/Node-22-5fa04e)
![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178c6)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-17-336791)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ed)
![License](https://img.shields.io/badge/License-MIT-green)

> Originally built as an undergraduate Information Systems project, then rebuilt:
> layered API in TypeScript, real schema migrations, a hardened auth flow, a test
> suite and a single-command Docker setup. The
> [Engineering decisions](#engineering-decisions) section explains the choices.

---

## Quickstart

The only requirement is Docker with Compose v2. Nothing is installed on your machine —
no Node, no npm, no PostgreSQL.

```bash
git clone https://github.com/<your-user>/Ordo-Gerenciador-de-Tarefas.git
cd Ordo-Gerenciador-de-Tarefas

make setup   # writes .env with freshly generated secrets
make up      # builds the images and starts the stack
```

Open **http://localhost:8080**, create an account and you are in.

```bash
make logs    # follow logs
make test    # run every test suite
make stop    # stop, keeping your data
make reset    # stop and discard the database volume
make help    # every available target
```

Without `make`, the equivalent is `cp .env.example .env` (then fill in the two secrets)
followed by `docker compose up -d --build`.

### Development, with hot reload

```bash
make dev
```

Front end on **http://localhost:4200** (rebuilds on save, proxies `/api` to the API),
API on **http://localhost:3000** (restarts on save). Both mount your working tree, so a
save restarts the server or rebuilds the bundle.

If those host ports are already taken, set `DEV_WEB_PORT` and `DEV_API_PORT` in `.env`.

---

## Architecture

```
                      ┌──────────────────────────────────────┐
  browser ───────────▶│ frontend  ·  nginx :8080             │
                      │  • serves the Angular bundle         │
                      │  • proxies /api ──────────┐          │
                      └───────────────────────────┼──────────┘
                                                  ▼
                      ┌──────────────────────────────────────┐
                      │ backend  ·  Node/Express :3000       │
                      │  routes → controllers → services     │
                      │                        → repositories│
                      └───────────────────────┬──────────────┘
                                              ▼
                      ┌──────────────────────────────────────┐
                      │ db  ·  PostgreSQL 17                 │
                      │  named volume, never published       │
                      └──────────────────────────────────────┘
```

The browser only ever talks to nginx. Because the API is reached through `/api` on the
same origin, the refresh-token cookie needs no cross-site exemption and the API URL
never has to be baked into the bundle.

### Repository layout

```
ordo-backend/
  src/
    config/env.ts            environment contract, validated at boot
    db/                      pool, migration runner, .sql migrations
    middleware/              authenticate, validate, rate limits, error handler
    modules/
      auth/                  register, login, refresh, logout
      users/                 profile and password changes
      tasks/                 CRUD, scoped to the owner
      health/                liveness and readiness probes
    shared/                  AppError, logger, token helpers
  tests/                     integration tests against a real database

ordo-frontend/
  src/app/
    core/
      guards/                authGuard, guestGuard
      interceptors/          token attachment, 401 refresh-and-retry
      models/                shared types
      services/              auth, tasks, users
      utils/                 timezone-safe date helpers
    pages/                   login, register, home, kanban, calendar, profile
    components/              navbar, new-task modal
    layouts/                 authenticated shell
  nginx/                     production server config
```

Each module is a vertical slice: the route declares the contract, the controller speaks
HTTP, the service holds the rules, and the repository is the only place that writes SQL.

---

## API

Every route is under `/api`. All task and user routes require
`Authorization: Bearer <accessToken>`.

| Method   | Route                     | Description                                | Auth |
| -------- | ------------------------- | ------------------------------------------ | ---- |
| `GET`    | `/health`                 | Liveness                                    | —    |
| `GET`    | `/health/ready`           | Readiness, including the database           | —    |
| `POST`   | `/auth/register`          | Create an account                           | —    |
| `POST`   | `/auth/login`             | Access token + refresh cookie               | —    |
| `POST`   | `/auth/refresh`           | Rotate the refresh token, issue a new token | cookie |
| `POST`   | `/auth/logout`            | Revoke the refresh token                    | cookie |
| `GET`    | `/auth/me`                | The authenticated user                      | ✔    |
| `PATCH`  | `/users/me`               | Change the display name                     | ✔    |
| `PATCH`  | `/users/me/password`      | Change the password, revoking all sessions  | ✔    |
| `GET`    | `/tasks?date=&status=&search=` | List the caller's tasks                | ✔    |
| `POST`   | `/tasks`                  | Create a task                               | ✔    |
| `GET`    | `/tasks/:id`              | One task                                    | ✔    |
| `PATCH`  | `/tasks/:id`              | Update any subset of fields                 | ✔    |
| `DELETE` | `/tasks/:id`              | Delete a task                               | ✔    |

Errors share one envelope, so clients can branch on `code` instead of parsing prose:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Request payload is invalid",
    "details": [{ "field": "password", "message": "Password must be at least 8 characters" }]
  }
}
```

### Example

```bash
curl -X POST http://localhost:8080/api/auth/register \
  -H 'Content-Type: application/json' \
  -d '{"name":"Ada","email":"ada@example.com","password":"a decent password"}'

TOKEN=$(curl -s -X POST http://localhost:8080/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"ada@example.com","password":"a decent password"}' \
  | python3 -c 'import json,sys; print(json.load(sys.stdin)["accessToken"])')

curl -X POST http://localhost:8080/api/tasks \
  -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"title":"Write the report","description":"Q4 numbers","dueDate":"2026-12-31"}'
```

---

## Security

| Concern | How it is handled |
| --- | --- |
| Password storage | bcrypt, cost 12, configurable |
| Session | 15-minute access token in memory + refresh token in an `httpOnly` cookie |
| Refresh tokens | Stored as SHA-256 hashes, rotated on every use, revocable |
| Password change | Revokes every refresh token, so other sessions die with it |
| Object-level access | Every task query carries `WHERE user_id = $n`; a foreign id returns 404 |
| Input validation | Zod schemas on body, query and params; unknown fields stripped |
| Brute force | 10 attempts per 15 min on credential routes, 600 per 15 min overall |
| Secrets | Environment only, validated at boot; the process refuses weak or missing ones |
| Transport headers | Helmet on the API, CSP and `X-Frame-Options`/`Referrer-Policy` at nginx |
| CORS | Explicit origin allow-list; a wildcard cannot be combined with credentials |
| Payload size | 64 kB at the API, 1 MB at nginx |
| Account enumeration | Login answers identically for an unknown email and a wrong password |
| Logs | Authorization headers, cookies and password fields are redacted |
| Containers | Non-root users, `no-new-privileges`, no compiler or test tooling in the images |

### Why not `localStorage`?

A token in `localStorage` is readable by any script that reaches the page, so a single XSS
bug hands over the session. Here the access token lives in a JavaScript variable and dies
with the tab, while the long-lived refresh token sits in an `httpOnly` cookie that scripts
cannot read. On reload the app silently exchanges the cookie for a new access token before
the router runs.

That trade is not free: an `httpOnly` cookie invites CSRF. It is mitigated with
`SameSite=Lax`, a cookie path scoped to `/api/auth`, and the fact that no state-changing
route authenticates by cookie — only `/auth/refresh` and `/auth/logout` read it.

### Reporting

The refresh cookie is marked `Secure` in production, so a non-localhost deployment must be
served over HTTPS or sessions will not persist. Browsers treat `http://localhost` as a
secure context, which is why the local stack works over plain HTTP.

---

## Testing

```bash
make test             # everything
make test-backend     # API integration tests, real PostgreSQL
make test-frontend    # Angular unit tests, headless Chrome
make lint             # ESLint and tsc on both halves
```

The API tests exercise a real database rather than a mocked one, because the properties
worth protecting — ownership scoping, unique emails, the status constraint — live in the
SQL. Several are regression tests for bugs found while modernising this project, including
the one below.

CI runs lint, typecheck, both suites, both image builds, and a smoke test that boots the
whole stack and asserts the API and SPA respond.

---

## Engineering decisions

**Found and fixed: an unauthenticated delete.** `DELETE /api/tasks/:id` had no auth
middleware and deleted by id alone:

```js
router.delete('/:id', async (req, res) => {
  await pool.query('DELETE FROM tasks WHERE id = $1', [id]);
```

Anyone could erase any user's task by guessing an integer. Authentication is now applied
to the whole task router rather than route by route, so a new route cannot ship without it,
and every statement is scoped by `user_id`. Two tests pin the behaviour.

**Found and fixed: updates that silently did nothing.** The client sent title, description
and date on update; the handler destructured only `status` and answered `200`. Changes
vanished with no error. `PATCH` now builds its `SET` clause from a fixed column map and
rejects an empty body.

**Layered modules over route files.** The original handlers parsed HTTP, built SQL and
mapped responses in one function, which is why the same field mapping existed in five
places. Splitting route/controller/service/repository means business rules are testable
without HTTP, and SQL has exactly one home.

**One language per layer.** The database said `title`/`due_date` while responses said
`titulo`/`data`, hand-mapped at every call site. Code and schema are English now;
Portuguese belongs in the interface.

**Migrations instead of an undocumented database.** There was no schema in the repository
at all — the project could not be run by anyone but its author. Migrations are plain `.sql`
files applied by a small runner that records what it has run and takes an advisory lock, so
concurrent instances cannot race.

**Dates as calendar dates.** `new Date().toISOString().split('T')[0]` was used for due
dates, which yields the wrong day for anyone west of UTC for part of every day. Dates are
now formatted from local parts, both in the API and the client, and a test documents it.

**Dropped server-side rendering.** The scaffold had SSR enabled while services touched
`localStorage` in their constructors, which breaks during prerendering. A private,
authenticated task board gains nothing from SSR, so it was removed rather than patched.

**Removed the fake data.** The dashboard had a hardcoded "weekly progress" chart and a
notification badge permanently showing `3`. Invented numbers are worse than an absent
feature, so both are gone until they are real.

### Known limitations

- Drag-and-drop on the board is a click-to-advance button, not a real drag interaction.
- No email verification or password reset; both need a mail provider.
- Refresh-token reuse is rejected but does not retroactively revoke the session family.
- Expired refresh rows are cleaned up by a repository method that no scheduler calls yet.

---

## Configuration

Every variable, its default and its purpose live in [`.env.example`](.env.example).
`make setup` generates the secrets for you. The API validates the whole environment at
startup and exits with a readable message if anything is missing, too short, or malformed.

| Variable | Default | Notes |
| --- | --- | --- |
| `APP_PORT` | `8080` | Host port for the app |
| `POSTGRES_USER` / `_PASSWORD` / `_DB` | `ordo` | Database credentials |
| `JWT_ACCESS_SECRET` | — | Required, ≥ 32 chars |
| `JWT_REFRESH_SECRET` | — | Required, ≥ 32 chars, different from the above |
| `ACCESS_TOKEN_TTL` | `15m` | Access token lifetime |
| `REFRESH_TOKEN_TTL_DAYS` | `7` | Refresh token lifetime |
| `CORS_ORIGINS` | `http://localhost:8080` | Comma-separated allow-list |
| `BCRYPT_ROUNDS` | `12` | 10–15 |
| `LOG_LEVEL` | `info` | pino levels |

If port 8080 is taken, set `APP_PORT` to something else and restart.

---

## License

[MIT](LICENSE)
