# nivo

Backend for a social media application: authentication, posts, a follow graph,
likes, comments, notifications, and realtime updates. Exposes GraphQL at
`/graphql`; REST exists only for the health check.

See [docs/README.md](./docs/README.md) for the current status and long-form
documentation. This file is a short entry point — it links instead of
duplicating.

## At a glance

| Layer | Choice | Purpose |
| ----- | ------ | ------- |
| Runtime | Node.js 24.x | `package.json` `engines` |
| Package manager | pnpm 11.x | `packageManager` |
| API framework | NestJS | GraphQL via Apollo |
| Authentication | Better Auth | sessions via `/api/auth/*` |
| Database | PostgreSQL + Drizzle | migrations via `drizzle-kit` |
| Realtime | Socket.IO + Redis | ephemeral fan-out only |

## Quick start

Local development:

```bash
pnpm install
cp .env.example .env   # set BETTER_AUTH_SECRET
pnpm run db:migrate
pnpm run start:dev     # http://localhost:3000
```

Docker stack:

```bash
cp .env.example .env   # set BETTER_AUTH_SECRET
docker compose config
docker compose build
docker compose up -d   # runs migrations via `migrate`, then `api`
```

The `migrate` service is one-shot and runs before `api`; `BETTER_AUTH_SECRET`
is required for the stack to start.

Docker is the recommended and verified path, but not mandatory: run the API on
the host against local Postgres and Redis by setting `DATABASE_URL` and
`REDIS_URL` in `.env`.

## Verify

```bash
pnpm run typecheck   # tsc --noEmit
pnpm run test        # unit tests
pnpm run lint        # oxlint
pnpm run format      # prettier over src/ and test/
```

E2E and integration tests run against `TEST_DATABASE_URL` (`nivo_test`). Optional
k6 load tests live in `test/load/`; see
[docs/testing/plan.md](./docs/testing/plan.md).

## Layout

```
src/modules/<domain>/   domain/, application/, infrastructure/, presentation/, index.ts
src/common/             database, errors, GraphQL
test/                   unit specs (*.spec.ts)
test/load/              k6 scripts (external binary)
docs/                   long-form documentation
```

Business logic lives in services, never resolvers; each module exports only its
`index.ts`. See
[docs/architecture/overview.md](./docs/architecture/overview.md).

## API surface

- `POST /graphql` — domain operations (queries + mutations); requires session cookie
  for protected operations.
- `GET /` — health check (REST only).
- `POST /api/auth/*` — Better Auth registration/login.

## Documentation

| Document | Covers |
| -------- | ------ |
| [docs/README.md](./docs/README.md) | status, prerequisites, getting started, commands, contributing |
| [docs/requirements/scope.md](./docs/requirements/scope.md) | v1 scope, actors, invariants, out of scope |
| [docs/architecture/overview.md](./docs/architecture/overview.md) | layers, boundaries, error flow |
| [docs/testing/plan.md](./docs/testing/plan.md) | test layers, conventions, k6 usage |
| [docs/ROADMAP.md](./docs/ROADMAP.md) | phased execution plan |
| [AGENTS.md](./AGENTS.md) | rules that apply to every change |

## Contributing

1. Branch off a non-`main` branch; never commit to `main`.
2. Follow [AGENTS.md](./AGENTS.md): Conventional Commits, typecheck + test + format
   before committing.
3. Update any documentation the change invalidates, in the same commit as the code.

## License

UNLICENSED (see `package.json`).
