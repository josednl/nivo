> **Status:** Conventions fixed. GraphQL error mapping is unit-tested. Unit, integration, and e2e
> suites are separated; the auth registration/login flow, the users profile flow, the posts
> CRUD flow, the feed flow, the like/unlike flow, the comment create/list/delete flow, the
> realtime socket handshake, and realtime dispatch (`notification.created` and
> `post.likeCountUpdated` delivered after the database transaction commits) have e2e coverage
> against a dedicated test database.
> Integration specs exist for profile cascades, upsert, handle uniqueness, post cascade,
> follows PK uniqueness, follower/following cascades, self-edge (23514), likes PK uniqueness
> and post/user cascades, feed ordering and pagination, comment create ordering, cascade,
> and foreign-key behaviour, and notification records (transactional writes, follow/like/comment
> addressing, self-address rejection, target-shape constraint, recipient/actor cascades,
> post-deletion cleanup) plus the read side: recipient-scoped listing and ordering, unread
> count, idempotent mark-as-read, and viewer-scoped mark-all.
> Redis is required for app boot (realtime fan-out); e2e tests derive `REDIS_URL` from the
> local Docker Compose service.
> **Last updated:** 2026-12-16

# Testing plan

How the codebase is tested, what each layer is for, and what is not worth a test.

## Principles

1. **Test business logic, not transport.** A service behaves the same whether it is reached
   through GraphQL or a socket. Test it there, once, rather than asserting that a resolver
   forwards its arguments.
2. **The cheapest layer that can catch the bug wins.** A wrong authorization rule is a
   service test. A wrong SQL column is an integration test. A broken route is an e2e test.
   Do not pay for an e2e test to catch a unit-test bug.
3. **No tests for trivial implementation details.** Coverage is a signal, not a goal. A test
   that asserts a getter returns the field it was assigned is cost without value.
4. **A failing test names the defect.** If the message does not tell you what broke, the
   test is not finished.

## Layers

| Layer       | Location                                     | Runner             | Needs infra         | Tests                                                           |
| ----------- | -------------------------------------------- | ------------------ | ------------------- | --------------------------------------------------------------- |
| Unit        | Co-located, `*.spec.ts`                      | `vitest run`       | No                  | Services, guards, pipes, pure rules, error mapping.             |
| Integration | `test/integration/`, `*.integration-spec.ts` | `test:integration` | Yes — PostgreSQL    | Drizzle queries, migrations, transactional behaviour, cascades. |
| E2E         | `test/`, `*.e2e-spec.ts`                     | `test:e2e`         | Yes — full app      | Critical user flows end to end through public transports.       |
| Load        | `test/load/`, k6 scripts                     | k6                 | Yes — running stack | Only performance-sensitive paths, on request.                   |

## Load tests (k6)

k6 is an external binary (not an npm dependency) and does not have a `pnpm` script. The scripts
reside in `test/load/*.graphql.js` and are executed against the running stack (`docker compose up -d`):

```
BASE_URL=http://localhost:3000 k6 run test/load/feed.graphql.js
BASE_URL=http://localhost:3000 k6 run test/load/like-post.graphql.js
```

Each script authenticates a user via the Better Auth HTTP interface
(`/api/auth/sign-up/email` + session cookie) and executes the operation
against `/graphql`. The scripts are "fire-and-forget": they create their own
data in `setup()` and require no cleanup between runs. The thresholds serve
as initial baselines (error rate < 1%, p95 < 500 ms) and are adjusted based
on measurements of actual critical paths.

## File conventions

- **Unit tests are co-located** with the implementation: `create-post.service.spec.ts` sits
  beside `create-post.service.ts`. This is the default and the large majority of tests.
- **One use case, one test file.** Since a use case is one service, it is also one spec, and
  a failing test names the operation that broke. The cost is a few dozen small files instead
  of a few large ones; that trade is deliberate and is made in
  [ADR-0002](../architecture/adr/ADR-0002-modular-monolith-hexagonal-lite.md).
- **Integration and e2e tests live under `test/`**, separated by directory.
- **Unit and e2e runners are separated.** `pnpm run test` excludes `*.e2e-spec.ts`;
  `pnpm run test:e2e` runs only those files.
- Naming: `filename.kind-spec.ts`, where kind is `unit`, `integration`, or `e2e`. The
  scaffold uses bare `*.spec.ts` for unit tests; adding the `unit` infix is optional.
- Integration tests use the `integration` suffix. e2e uses `e2e`.

## Assembling a module under test

Every module exposes a `compose.ts` that assembles it for tests, with optional overrides.

```ts
// src/modules/posts/compose.ts
import { Test, type TestingModuleBuilder } from '@nestjs/testing';
import { DatabaseModule } from '#common/database/index.js';
import { PostsModule } from './posts.module.js';

export function composePostsModule(
  configure: (builder: TestingModuleBuilder) => TestingModuleBuilder = (builder) => builder,
) {
  return configure(Test.createTestingModule({ imports: [DatabaseModule, PostsModule] }));
}
```

Integration tests call it instead of repeating `Test.createTestingModule`. That is the whole
reason the file exists — a module whose tests wire dependencies inline has not gained
anything from having it.

**What `compose.ts` is not:** a second composition root for production. NestJS builds its
container from the `@Module` decorator, so the wiring lives there and stays there. `compose.ts`
is imported directly by tests and is deliberately **not** re-exported from `index.ts` — if it
were, production code could import the test assembler.

## Cross-module test rules

- **A test imports another module only through its `index.ts`.** Reaching into
  `../notifications/infrastructure/` from a `posts` test defeats the boundary the test
  exists to protect.
- **Cross-module writes are tested as one operation.** When
  `comments.AddCommentService.add()` writes to two modules in one transaction, the test
  asserts both rows land and that neither lands when the second step fails. Two tests cannot
  see the transaction, so they cannot verify the invariant that matters.
- **Use `compose.ts` overrides to substitute a fake** when a test is not about the
  collaborating module. Overriding is the point of the file; if every test runs the real
  collaborator, the abstraction is unused.

## What to test

**Centralized error mapping** is tested as a unit because clients branch on
`extensions.code`. Assert the code and any field details, not message wording.

**Service tests** are the backbone. For each public method, cover:

- the happy path,
- each authorization branch (owner, non-owner, anonymous),
- the not-found branch,
- the conflict branch, where the operation is not idempotent,
- the state left behind when a later step fails, if the method writes more than once.

**Integration tests** earn their cost when the behaviour lives in SQL, not in TypeScript:
cascading deletes, unique constraint violations, transaction rollback, and index-dependent
query plans. A query that a service test would mock away needs a real database behind it.
The `follows/` integration spec covers the `follows` table invariants directly in SQL:
PK uniqueness (23505), `ON DELETE CASCADE` on both `follower_id` and `following_id`, and
the self-edge CHECK (23514). A unit service spec co-located with `follow.service.ts`
covers the self-follow guard.

**E2E tests** are reserved for critical flows — registration and login, publishing a post,
and the follow edge appearing in a feed. A handful of them, running the real schema.

## What not to test

- Getters, setters, and DTO field mappings.
- Framework behaviour. NestJS and Drizzle already test themselves; a test asserting that a
  decorator is present tests the decorator library.
- Private methods. Test through the public surface, or the test is coupled to structure.
- Error message wording, except for the `extensions.code` that clients actually branch on.

## Test data

The auth e2e suite uses a dedicated `nivo_test` database. Its setup derives the database name
from `DATABASE_URL` (or uses `TEST_DATABASE_URL`), refuses to run unless the name ends in
`_test`, creates the database when missing, applies migrations, and truncates the auth tables
between tests. The shared truncate helper is now `truncateDatabase` (auth tables plus cascaded
domain tables). General domain test data remains deferred.

## Commands

Verified against `package.json` on the date above.

| Command                     | Runs                                        | Status                                    |
| --------------------------- | ------------------------------------------- | ----------------------------------------- |
| `pnpm run test`             | Unit tests via Vitest                       | Available                                 |
| `pnpm run test:watch`       | Unit tests in watch mode                    | Available                                 |
| `pnpm run test:cov`         | Unit tests with V8 coverage                 | Available                                 |
| `pnpm run test:debug`       | Vitest inspector, no parallelism            | Available                                 |
| `pnpm run test:e2e`         | E2E tests, `vitest.config.e2e.ts`           | Available — auth, users profile, posts, follows, feed, like/unlike, notifications read, and realtime dispatch flows covered |
| `pnpm run typecheck`        | Type check, `tsc --noEmit`                  | Available                                 |
| `pnpm run test:integration` | Integration tests, `vitest.config.integration.ts` | Available — profile cascades, upsert, handle uniqueness; post cascade; follows PK uniqueness, follower/following cascades, and self-edge (23514); likes PK uniqueness and post/user cascades; feed ordering and pagination |
| `pnpm run lint`             | `oxlint --type-aware src/ test/`            | Available                                 |
| `pnpm run format`           | Prettier over `src/**/*.ts`, `test/**/*.ts` | Available — does not cover `docs/**/*.md` |

## Definition of done for a change

A change is done when:

1. `pnpm run test` passes.
2. `pnpm run test:e2e` passes, if the change touches a critical flow.
3. `pnpm run lint` passes.
4. `pnpm run typecheck` passes.
5. New behaviour has a test. Changed behaviour has an updated test.
6. Code is formatted.
7. Documentation that the change invalidates has been updated in the same commit.

## Related

- [Scope](../requirements/scope.md)
- [Architecture overview](../architecture/overview.md)
