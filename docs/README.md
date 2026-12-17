> **Status:** Accurate as of 2026-12-17. The project has a NestJS scaffold with GraphQL/Apollo,
> centralized error mapping, database wiring, Redis wired for realtime fan-out, the Better Auth
> integration (persistence, guards, context, `me` query), and six domain capabilities: `users/`
> with profile read (`profile(handle)`) and update (`updateProfile`), `posts/` with create, read,
> update, delete, and feed of followed users' posts, `follows/` with follow/unfollow and public
> follower/following lists (migration `0003_friendly_kree`, self-follow guard + DB CHECK,
> integration tests), `likes/` with like/unlike and the count on a post, `comments/` with create,
> list, and delete on a post (migration `0006_happy_pet_avengers`), and `notifications/` with
> records for follow, like, and comment events written in the same transaction as the triggering
> operation (migration `0007_ordinary_bill_hollister`), plus listing, mark-as-read, and unread
> count; the Socket.IO gateway is wired with handshake authentication, and realtime event
> dispatch is wired: `notification.created` and `post.likeCountUpdated` are pushed to connected
> clients after the database transaction commits.
> Production: multi-stage Docker image plus Docker Compose stack (API, Postgres, Redis, one-shot
> Drizzle migration service).
> **Last updated:** 2026-12-17

# nivo

Backend for a social media application: authentication, posts, a follow graph, likes,
comments, notifications, and realtime updates.

**Read [ADR-0001](architecture/adr/ADR-0001-learning-driven-stack.md) first.** The stack was
chosen to learn unfamiliar technology, not on technical merit. Several decisions here are
therefore provisional by design, and the architecture doc separates the two kinds.

## Documentation

| Document                                                 | What it covers                                                 |
| -------------------------------------------------------- | -------------------------------------------------------------- |
| [requirements/scope.md](requirements/scope.md)           | What v1 does and what it refuses to do.                        |
| [architecture/overview.md](architecture/overview.md)     | Layers, module boundaries, error flow, forbidden dependencies. |
| [architecture/adr/README.md](architecture/adr/README.md) | When to record a decision, and the template.                   |
| [testing/plan.md](testing/plan.md)                       | Test layers, file conventions, and what is not worth a test.   |
| [ROADMAP.md](ROADMAP.md)                                 | Phased execution plan from scaffold to v1.                     |
| [../AGENTS.md](../AGENTS.md)                             | Contribution rules that apply to every change.                 |

`AGENTS.md` holds the short rules that must always be in context. The documents here hold
the long form. Neither restates the other.

## Prerequisites

- **Node.js** — the required version is pinned in `package.json` (`engines.node`) and in the
  Dockerfile (`ARG NODE_VERSION`); both must be kept in sync.
- **pnpm** — the package manager for this repository; pinned in `package.json` (`packageManager`).
- **Docker** — required to run the production stack; see [`docker-compose.yml`](../docker-compose.yml).
- **PostgreSQL** — run via Docker Compose; see [`docker-compose.yml`](../docker-compose.yml).
- **Redis** — run via Docker Compose; see [`docker-compose.yml`](../docker-compose.yml). Used for
  realtime fan-out (ephemeral only, no domain data).

## Environment

Copy [`.env.example`](../.env.example) to `.env` and set `BETTER_AUTH_SECRET` to a random value.
`BETTER_AUTH_SECRET` is required for the Compose stack (`docker-compose.yml` fails otherwise) and
is never copied into the image. `BETTER_AUTH_URL` defaults to `http://localhost:3000`. The e2e
suite derives `nivo_test` from `DATABASE_URL` unless `TEST_DATABASE_URL` is set, and refuses to
run against a database whose name does not end in `_test`.

When using `docker compose up`, the `api` service derives `DATABASE_URL` and `REDIS_URL` from the
Compose services themselves (`postgres`, `redis`), so the `localhost` values in `.env` only apply
when running the app on the host.

## Getting started

Steps verified against `package.json` and `src/` on the date above.

```bash
pnpm install          # install dependencies
pnpm db:migrate       # apply pending database migrations
pnpm run start:dev    # start in watch mode on http://localhost:3000
pnpm run test         # run unit tests

docker compose config # validate variable interpolation (requires BETTER_AUTH_SECRET)
docker compose build  # builds API image and migration service
docker compose up -d  # run migrations and start the stack in the background.
```

Everything described in [scope.md](requirements/scope.md) is a target, not a description of current behaviour.

## Commands

| Command                  | Purpose                                    |
| ------------------------ | ------------------------------------------ |
| `pnpm run start:dev`     | Start with watch mode.                     |
| `pnpm run start`         | Start without watch mode.                  |
| `pnpm run build`         | Compile to `dist/`.                        |
| `pnpm run start:prod`    | Run the compiled build.                    |
| `pnpm run test`          | Unit tests.                                |
| `pnpm run test:watch`    | Unit tests in watch mode.                  |
| `pnpm run test:cov`      | Unit tests with coverage.                  |
| `pnpm run test:debug`    | Vitest inspector, no file parallelism.     |
| `pnpm run test:e2e`      | E2E tests against the test database.       |
| `pnpm run test:integration` | Integration tests against the test database. |
| `pnpm run auth:generate` | Regenerate the Better Auth Drizzle schema. |
| `pnpm run db:generate`   | Generate a Drizzle migration.              |
| `pnpm run db:migrate`    | Apply pending database migrations.        |
| `docker compose config`  | Validates the interpolation of variables from the stack. |
| `docker compose build`   | Build API image and migrations service. |
| `docker compose up -d`   | Run migrations and start the stack in the background. |
| `pnpm run db:studio`     | Open Drizzle Studio.                       |
| `pnpm run typecheck`     | Type check with `tsc --noEmit`.            |
| `pnpm run lint`          | `oxlint`, type-aware.                      |
| `pnpm run format`        | Prettier over `src/` and `test/`.          |

## Local tooling

This repo ships a few local tools that are available in the environment; none are required.

### MCPs (`opencode.json`)

| MCP              | Type   | Purpose                                                               |
| ---------------- | ------ | --------------------------------------------------------------------- |
| `context7`       | remote | Up-to-date library/framework docs (NestJS, Drizzle, GraphQL, etc.).   |

### Project skills (`.opencode/skills/`)

| Skill                  | Purpose                                                                                         |
| ---------------------- | ----------------------------------------------------------------------------------------------- |
| `nivo-vertical-slice`  | End-to-end workflow for adding one use case/module following the layering rules.                |
| `nivo-backend-review`  | Review checklist for boundaries, auth, transactions, errors, and tests.                         |
| `test-first`           | Red-green-refactor for behavior changes/bugs at the cheapest test layer.                        |
| `grilling`             | Stress-tests a plan/decision before implementation.                                             |
| `systematic-debugging` | Root-cause-first debugging process for failures/unexpected behavior.                            |

## Working on this codebase

1. Check the branch. Never commit to `main`; branch first.
2. Read [AGENTS.md](../AGENTS.md) — it is the source of truth for conventions.
3. Keep the layering rules in [overview.md](architecture/overview.md). Business logic in a
   resolver or a controller is the most common way to violate them.
4. Update any documentation the change invalidates, in the same commit as the code.
