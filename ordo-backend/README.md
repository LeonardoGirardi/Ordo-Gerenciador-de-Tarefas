# ordo-backend

Express 5 + TypeScript REST API for Ordo, backed by PostgreSQL. See the
[root README](../README.md) for setup, architecture and the API reference.

Each module under `src/modules/` is a vertical slice:

```
routes        declares the contract: method, path, middleware
controllers   HTTP only — read the request, call a service, shape a response
services      business rules, testable without HTTP
repositories  the only place that writes SQL
```

| Script                | Description                                   |
| --------------------- | --------------------------------------------- |
| `npm run dev`         | tsx watch mode                                |
| `npm run build`       | Compile to `dist/` and copy migrations        |
| `npm start`           | Run the compiled server                       |
| `npm run migrate`     | Apply pending migrations                      |
| `npm test`            | Vitest integration tests (needs a database)   |
| `npm run lint`        | ESLint with type-aware rules                  |
| `npm run typecheck`   | `tsc --noEmit`                                |

## Adding a migration

Drop a new file in `src/db/migrations/` named `NNN_description.sql`. The runner applies
files in lexical order inside a transaction each, records them in `schema_migrations`, and
holds an advisory lock so two booting instances cannot race. Migrations run automatically
on server start.
