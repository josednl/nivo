# nivo - social media clone

## Project Overview

This project is the backend of a full-stack social media application where users can authenticate, customize their profiles, create and share posts, interact with other users, and manage their social connections.

## Documentation

Long-form documentation lives in [`docs/`](docs/README.md). This file holds the short rules that must always be in context; the documents there hold the detail. Neither restates the other — link instead of duplicating.

- [`docs/README.md`](docs/README.md) — onboarding, commands, and the current gap between the prescribed stack and what is installed.
- [`docs/requirements/scope.md`](docs/requirements/scope.md) — what v1 does and explicitly does not do.
- [`docs/architecture/overview.md`](docs/architecture/overview.md) — layers, module boundaries, error flow, forbidden dependencies.
- [`docs/architecture/adr/README.md`](docs/architecture/adr/README.md) — when to record a decision, and the template.
- [`docs/testing/plan.md`](docs/testing/plan.md) — test layers, file conventions, and what is not worth a test.

Update any document the change invalidates, in the same commit as the code.

## Tech Stack

- **Language:** TypeScript
- **Runtime:** Node.js
- **Web Framework:** NestJS
- **API:** GraphQL
- **Realtime:** Socket.IO
- **Authentication:** Better Auth
- **Password Hashing:** scrypt
- **Database:** PostgreSQL
- **ORM:** Drizzle
- **Data Validation:** Zod
- **Caching:** Redis
- **Unit/Integration Testing:** Vitest
- **E2E Testing:** Supertest
- **Load Testing:** k6
- **Package Manager:** pnpm

> Prescribed stack. It is **not** the same as what is installed — see
> [docs/README.md](docs/README.md#prerequisites) for what is wired up today, and
> [docs/testing/plan.md](docs/testing/plan.md#commands) for which commands exist.

## Code Style

- Use ES modules (import/export), not CommonJS.
- **Subpath imports:** Use Node.js subpath imports (`#...`) for cross-module access. Use relative imports for references within the same module.
- **Naming:** PascalCase for classes, components and types. camelCase for variables and functions. UPPER_SNAKE_CASE for constants.
- Prefer explicit types over `any`.
- Favor composition over inheritance.

## Technical Constraints

- Keep TypeScript strict mode enabled.
- Use Drizzle for all database access.
- Use repositories only when they provide meaningful separation or reuse.
- Do not introduce unnecessary abstractions.

## Architecture

**Modular monolith, modules organized by domain, four-layer hexagonal-lite split.** One deployable, one module per business domain, and a bounded form of the ports-and-adapters pattern.

- **One use case, one service, one file.** A service never accumulates unrelated operations, and no second layer goes between the resolver and the work.
- **A module imports only another module's `index.ts`** — never its repository. Another module's table may be imported through its `index.ts` only to declare a foreign key or cascade; it is never queried or written from outside the module. `index.ts` declares the public API.
- **Cross-module writes share one Drizzle transaction**, opened and committed by the module that owns the user-facing operation.
- Keep business logic out of resolvers and gateways; Drizzle access belongs in `infrastructure/`; Zod schemas live in `presentation/`.
- **REST is the health check only**; a domain operation is GraphQL.

Layers, module layout, the "hexagonal-lite" boundary, and the `domain/` rules are in [`docs/architecture/overview.md`](docs/architecture/overview.md); reasoning in [ADR-0002](docs/architecture/adr/ADR-0002-modular-monolith-hexagonal-lite.md).

## GraphQL

- Keep GraphQL schemas explicit and strongly typed.
- Validate and authorize requests at the application boundary.
- Avoid unnecessary resolvers and schema abstractions.

## GraphQL Error Handling

Services throw domain-specific error classes (`NotFoundError`, `ForbiddenError`, `ConflictError`, etc.), never `GraphQLError` directly. A centralized `formatError` in the `GraphQLModule` maps them to a semantic `extensions.code` (`NOT_FOUND`, `FORBIDDEN`, `CONFLICT`, `VALIDATION_FAILED`, `UNAUTHENTICATED`, `INTERNAL_ERROR`); resolvers contain no `try`/`catch` for error translation. Full mapping in [`docs/architecture/overview.md#error-flow`](docs/architecture/overview.md#error-flow).

## Database

- PostgreSQL is the source of truth for persistent application data.
- Prefer normalized relational models.
- Use foreign keys and appropriate indexes.
- Generate a new migration for every schema change.
- Never edit or delete existing migrations that have been applied.

## Redis

- Use Redis only for ephemeral data, caching, rate limiting, queues, or realtime infrastructure.
- Do not use Redis as the primary datastore for persistent domain data.

## Realtime

- Never trust Socket.IO connections, payloads, or events.
- Authenticate connections and authorize every event.
- Validate all incoming event data server-side.
- Verify resource ownership or membership before accessing or broadcasting private data.

## Security

- Never store passwords in plain text.
- Never implement password hashing algorithms manually.
- Validate all user input server-side.
- Never rely on client-side validation.
- Authorize every protected route and server-side operation.

## Development Workflow

Before modifying any files:

1. Check the current branch.
2. If the current branch is `main`, create and switch to a new feature branch.
3. Never commit directly to `main`.
4. Continue working only after switching to a non-`main` branch.

Before finalizing changes, run `pnpm run typecheck` and `pnpm run test`, and format the code. Add tests for meaningful behavior changes or important logic; do not add tests solely for coverage. See [`docs/README.md`](docs/README.md#working-on-this-codebase) and [`docs/testing/plan.md`](docs/testing/plan.md#definition-of-done-for-a-change).

## Testing

Co-locate unit tests with implementation files; keep integration and e2e tests under `test/`. Unit test business logic in isolation, before transport. Test layers, file conventions, and what is not worth a test are in [`docs/testing/plan.md`](docs/testing/plan.md).

## Commits

- Use atomic commits.
- Follow **Conventional Commits**: type(scope): description
- Commit messages must be written in English.
- Ensure tests and type checking pass before committing.

## Dev Environment Tips

- **PowerShell:** Do not use `&&` since it is unsupported in older PowerShell versions. Instead use: `command1; if ($?) { command2 }`.

## General

Keep it simple (KISS, YAGNI). Before adding code, ask: can native Node.js/Web APIs solve it, can an existing dependency already solve it, is this abstraction actually reducing complexity? Solve the problem with the smallest maintainable solution. Every dependency, abstraction, and line of code has a maintenance cost — avoid premature optimization, unnecessary design patterns, and speculative abstractions. Do not blindly implement requests; when choosing a simpler solution, briefly explain why it improves maintainability.

Use pnpm for dependency management, and prefer well-maintained, established packages when a dependency is justified.

### Language

- All code, comments and documentation must be written in English.
