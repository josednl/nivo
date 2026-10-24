---
name: nivo-backend-review
description: Use when reviewing a nivo backend diff, self-checking a change before commit, or auditing a module for layering, authorization, transactions, error handling, and test placement.
---

# nivo backend review

Review the diff against the rules in [`AGENTS.md`](../../../AGENTS.md),
[`docs/architecture/overview.md`](../../../docs/architecture/overview.md), and
[`docs/testing/plan.md`](../../../docs/testing/plan.md). Report findings with `file:line` and a
severity of **blocking** or **non-blocking**. Do not rewrite unrelated code while reviewing.

## Boundaries

- A module imports another module only through its `index.ts` — never a repository, a service
  file, or a table.
- No module reaches into another module's `infrastructure/`.
- `compose.ts` is imported by tests only and is not exported from `index.ts`.
- Shared infrastructure lives in `common/` only when at least two modules use it.
- A new module maps to a business domain, not to a technical layer.

## Layers

- Resolvers and gateways contain no business logic, no lookups, and no database access.
- No Drizzle access outside `infrastructure/`.
- `domain/` contains pure rules and module errors only: no NestJS, no Drizzle, no I/O.
- One use case, one service, one file; no service accumulates unrelated operations.
- Repositories exist only for real separation or reuse; a single-use query is inlined.
- No port interface with a single implementation.

## Authorization and security

- Every operation authorizes the viewer, including anonymous access.
- Ownership is checked server-side for update, delete, and private reads.
- A resource the viewer may not see does not leak its existence through the error code.
- Realtime: the handshake is authenticated, every event is validated, and every subject is
  authorized. The gateway calls the same service as the resolver.
- Input is validated with a Zod schema at the boundary; client-side validation is never trusted.
- No secret, token, password, or session value is logged or returned.

## Transactions

- Cross-module writes run in one transaction opened by the module that owns the user-facing
  operation.
- Repository methods accept an optional transaction handle and join the caller's transaction.
- Realtime events are emitted after commit, never before.
- Deleting an entity removes its dependent rows in the same operation.

## Errors

- Services throw domain errors, never `GraphQLError`.
- Resolvers contain no `try`/`catch` for error translation; `formatError` is the only mapper.
- Module-specific errors live in that module's `domain/errors/`.
- Unknown exceptions become `INTERNAL_ERROR` without stack traces or internal messages.
- Clients can branch on `extensions.code`, not on message wording.

## API and data

- Rows are mapped to explicit GraphQL object types; no Drizzle row type crosses the boundary.
- REST exists only for the health check in `src/app.controller.ts`.
- Schemas and types are explicit; `any` is avoided.
- Every invariant has a database constraint and the appropriate index.
- Migrations are new files; applied migrations are never edited or deleted.
- Documentation invalidated by the change is updated in the same commit.

## Tests

- Service tests are co-located and cover happy path, owner/non-owner/anonymous, not-found, and
  conflict branches.
- SQL behaviour — cascades, unique constraints, rollback — is tested against a real database in
  `test/integration/`, not mocked away.
- E2E tests are limited to critical flows through GraphQL.
- Cross-module writes are asserted as one operation, including the rollback case.
- No tests for getters, setters, DTO mappings, framework decorators, private methods, or error message wording.

## Output

Order findings by severity. For each one, state the rule, the location, and the observable
consequence. If no findings survive the checklist, say so explicitly.
