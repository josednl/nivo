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

**Modular monolith, modules organized by domain, four-layer hexagonal-lite split.** One deployable, one module per business domain, and a bounded form of the ports-and-adapters pattern. Long form in [`docs/architecture/overview.md`](docs/architecture/overview.md); reasoning in [ADR-0002](docs/architecture/adr/ADR-0002-modular-monolith-hexagonal-lite.md).

### Module rules

- **One use case, one service, one file.** `create-post.service.ts` holds `CreatePostService`. A service never accumulates unrelated operations, and no second layer goes between the resolver and the work.
- Keep business logic out of GraphQL resolvers and Socket.IO gateways.
- Keep resolvers and gateways focused on transport/API concerns.
- **REST is the health check only**, at `src/app.controller.ts`, outside `modules/`. A module's `presentation/` holds resolvers and gateways, never a controller. A domain operation does not get a REST endpoint.
- Keep database access out of `presentation/` and `application/`; it belongs in `infrastructure/`.
- Keep validation separate from business logic — Zod schemas live in `presentation/`, at the boundary.
- Do not expose database models directly through the GraphQL API.
- Prefer small, focused modules.
- **A module imports only from another module's `index.ts`** — never its repository, never its tables.
- **`index.ts` declares the public API.** What is absent from it does not cross. A module's internals are not its contract.
- **Cross-module writes share one Drizzle transaction.** Every repository signature takes an optional transaction handle; the module that owns the user-facing operation opens and commits it.
- **Do not add a `domain/` folder unless the module has pure rules or its own domain errors.** No aggregate justification, no folder.
- **A folder with one file is probably a file.**

### "Hexagonal-lite" means

The layer structure is canonical; the **ports are not**.

- **No port interfaces.** `domain/` declares no `IPostRepository`; `application/` imports the concrete Drizzle repository. A port appears only when a second implementation or a test double earns it.
- **No framework-free application layer.** `domain/` does not import NestJS; `application/` does, because its services are `@Injectable()`.
- **No aggregates by default.** Only where an invariant justifies one.

This is **not** Clean Architecture — its defining feature is the use-case/entity separation, and there is nothing here to separate them from: `domain/` exists in one of the eight modules, so the other seven have no entity layer at all. The `presentation/` folder name is the one convention borrowed from it.

If a change starts adding interfaces, indirection layers, or a network boundary between modules, that is a departure from this decision, not an improvement to it.

## GraphQL

- Keep GraphQL schemas explicit and strongly typed.
- Validate and authorize requests at the application boundary.
- Avoid unnecessary resolvers and schema abstractions.

## GraphQL Error Handling

- Services throw domain-specific error classes (`NotFoundError`, `ForbiddenError`, `ConflictError`, etc.), never `GraphQLError` directly — keeps business logic decoupled from the GraphQL layer.
- A centralized `formatError` in the `GraphQLModule` maps domain errors to `GraphQLError` with a semantic `extensions.code` (`NOT_FOUND`, `FORBIDDEN`, `CONFLICT`, `VALIDATION_FAILED`, `UNAUTHENTICATED`, `INTERNAL_ERROR`).
- Unhandled exceptions are caught, logged internally, and returned to the client as a generic `INTERNAL_ERROR` — never leak stack traces or internal messages.
- Input validation errors (Zod) are handled at the validation boundary, before reaching the resolver, and returned as `VALIDATION_FAILED` with field-level details in `extensions`.
- Resolvers do not contain try/catch blocks for error translation — that logic lives entirely in `formatError`.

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

- Always type check before considering a task complete.
- Format code before committing.
- Before finalizing changes, run:
  - `pnpm run typecheck`
  - `pnpm run test`
- Add tests for meaningful behavior changes or important logic.
- Do not add tests solely for coverage or to verify trivial implementation details.

Before modifying any files:

1. Check the current branch.
2. If the current branch is `main`, create and switch to a new feature branch.
3. Never commit directly to `main`.
4. Continue working only after switching to a non-`main` branch.

## Testing

- Co-locate unit tests with implementation files.
- Keep integration tests under a dedicated directory.
- Unit test business logic in isolation.
- Use integration tests for interactions with PostgreSQL, Redis, and other infrastructure.
- Use E2E tests for critical user flows and API behavior.
- Use load tests only for performance-sensitive or explicitly requested scenarios.
- Test business logic before HTTP endpoints whenever possible.

Long form in [`docs/testing/plan.md`](docs/testing/plan.md).

## Commits

- Use atomic commits.
- Follow **Conventional Commits**: type(scope): description
- Commit messages must be written in English.
- Ensure tests and type checking pass before committing.

## Dev Environment Tips

- **PowerShell:** Do not use `&&` since it is unsupported in older PowerShell versions. Instead use: `command1; if ($?) { command2 }`.

## General

### Ponytail Mindset (Lazy Senior Developer)

Apply the **KISS principle** and the **Reflex Ladder** for every implementation:

1. **YAGNI** — Don't build features that are not currently needed.
2. **Platform First** — Prefer native Node.js and Web APIs when they are sufficient.
3. **Existing Dependency** — Do not add a dependency without a concrete use case.

- Prefer well-maintained, established packages when a dependency is justified.
- Use pnpm for dependency management.

4. **Minimum Code** — Solve the problem with the smallest maintainable solution.

### Best Code is No Code

Every dependency, abstraction and line of code has a maintenance cost.

Avoid:

- premature optimization
- unnecessary design patterns
- speculative abstractions

### Language

- All code, comments and documentation must be written in English.

## Critical Thinking

Do not blindly implement requests.

Before adding new code, ask:

1. Can this be solved with native browser or Node.js features?
2. Can an existing dependency already solve it?
3. Is this abstraction actually reducing complexity?
4. Is there a simpler implementation?

When choosing a simpler solution, briefly explain why it improves maintainability.
