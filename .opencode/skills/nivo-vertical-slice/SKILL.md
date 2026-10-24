---
name: nivo-vertical-slice
description: Use when adding or changing a backend use case, module, resolver, repository, Drizzle table, migration, or GraphQL operation in nivo. Drives one change end to end through the modular monolith layers.
---

# nivo vertical slice

Implement exactly one user-facing operation at a time. The repository's rules live in
[`AGENTS.md`](../../../AGENTS.md), [`docs/architecture/overview.md`](../../../docs/architecture/overview.md),
and [`docs/testing/plan.md`](../../../docs/testing/plan.md); read them before the first edit and do
not restate them in code comments.

## Preconditions

- The branch is not `main`. If it is, create a feature branch first.
- The operation is in [`docs/requirements/scope.md`](../../../docs/requirements/scope.md). If it is
  an open question, settle it before coding.
- The owning module exists in the module table, or the new module owns a business domain rather
  than a technical layer.
- Required dependencies are installed. Do not fake them with stubs:
  wire the dependency in a separate change first.

## Order of work

1. **Schema** — `infrastructure/<name>.schema.ts`. Add foreign keys, indexes, and uniqueness
   constraints for every invariant the table must protect. Generate a new migration; never edit
   an applied one.
2. **Repository** — `infrastructure/<name>.repository.ts`, only when it provides real separation
   or reuse. Otherwise inline the query. Accept an optional transaction handle so callers can
   join a transaction.
3. **Domain** — `domain/` only if the module has a pure rule or its own error. Keep it free of
   NestJS, Drizzle, and I/O.
4. **Service** — `application/<verb>-<noun>.service.ts`, one operation per file, decorated with
   `@Injectable()`. It owns authorization, orchestration, and the transaction for cross-module
   writes. It throws domain errors, never `GraphQLError`.
5. **Validation** — `presentation/<operation>.zod.ts`. Parse raw input at the boundary before the
   service runs.
6. **GraphQL** — `presentation/*.types.ts` and `presentation/*.resolver.ts`. The resolver maps
   input to a service call and rows to object types. No lookups, no business logic, no
   `try`/`catch` for error translation.
7. **Realtime** — if the operation emits an event, the gateway calls the same service the resolver
   calls, authorizes the subscriber, and emits only after the transaction commits.
8. **Wiring** — update `<module>.module.ts`; export only the target module's public API from
   `index.ts`; keep `compose.ts` for test assembly and never re-export it.
9. **Tests** — co-locate `*.spec.ts` service tests; put SQL-dependent tests in
   `test/integration/`; reserve e2e for critical flows. Follow `test-first`.
10. **Docs** — update every document the change invalidates in the same commit.

## Slice checklist

- [ ] One use case, one service, one file — no second layer between resolver and work.
- [ ] No Drizzle query outside `infrastructure/`.
- [ ] Other modules are imported only through their `index.ts`.
- [ ] Authorization runs on every operation, including realtime events.
- [ ] Cross-module writes share one transaction opened by the owning module.
- [ ] Database rows are mapped to GraphQL types and never exposed directly.
- [ ] New invariants have a database constraint, not only a service check.
- [ ] Tests cover happy path, authorization branches, not-found, and conflict where relevant.
- [ ] `pnpm run test`, `pnpm run lint`, and `pnpm run format` pass; `pnpm run typecheck` once it exists.
