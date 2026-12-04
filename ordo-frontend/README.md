# ordo-frontend

Angular 19 single-page app for Ordo. See the [root README](../README.md) for setup,
architecture and the API reference.

Everything runs in Docker; no local Node installation is required.

```bash
make dev            # from the repository root: dev server on :4200
make test-frontend  # headless Chrome unit tests
make lint           # ESLint over TypeScript and templates
```

Inside a container (`docker compose -f compose.test.yaml run --rm --entrypoint sh frontend-test`):

| Script          | Description                        |
| --------------- | ---------------------------------- |
| `npm start`     | Dev server with the `/api` proxy   |
| `npm run build` | Production bundle into `dist/`     |
| `npm test`      | Karma + Jasmine, headless          |
| `npm run lint`  | ESLint                             |
