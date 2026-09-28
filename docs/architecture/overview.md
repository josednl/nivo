> **Status:** Target — the module layout below does not exist yet. `src/` contains only the NestJS scaffold.
> **Last updated:** 2026-09-27

# Architecture overview

How the system is put together and which dependency directions are forbidden.
The layout described here is a target, not a description of current code.

## Layers

Dependencies point downward only. A layer may know the layer beneath it and nothing else.

```
  ┌──────────────────────────────────────────────────────────────┐
  │  TRANSPORT                                                  │
  │  GraphQL resolvers · Zod validation pipe · auth guard       │
  │  Socket.IO gateways                                         │
  └───────────────────────────┬──────────────────────────────────┘
                              │  DTOs, never database rows
  ┌───────────────────────────▼──────────────────────────────────┐
  │  DOMAIN                                                     │
  │  Services · authorization · domain errors · business rules  │
  └───────────────────────────┬──────────────────────────────────┘
                              │  repository interfaces
  ┌───────────────────────────▼──────────────────────────────────┐
  │  PERSISTENCE                                                │
  │  Drizzle repositories · schema · migrations                 │
  └───────────────────────────┬──────────────────────────────────┘
                              │  SQL
  ┌───────────────────────────▼──────────────────────────────────┐
  │  POSTGRESQL          (source of truth)                      │
  └──────────────────────────────────────────────────────────────┘

  REDIS — sidecar. Caching, rate limits, queues, realtime fan-out.
  Ephemeral only. Never the source of truth for domain data.
```

### The rules that follow from this

- **Resolvers and controllers contain no business logic.** They map input to a service call
  and the result to the response shape.
- **No database access outside the persistence layer.** No Drizzle query in a resolver, in a
  service, or in a gate.
- **Database rows are never exposed through the API.** They are mapped to GraphQL object
  types. This keeps the schema stable when the schema changes.
- **Services throw domain errors**, never `GraphQLError`. See [Error flow](#error-flow).
- **Repositories exist only when they provide real separation or reuse.** A single query
  used in one place does not get a repository. Default to inlining the query.

## Module boundaries

One module per domain area. Modules own their tables, their services, and their resolvers,
and communicate through exported services — never by reaching into another module's tables.

```
src/
  modules/
    auth/           registration, login, session resolution
    users/          profile read and update
    posts/          post lifecycle and feed queries
    follows/        the follow graph
    social/         likes and comments
    notifications/  notification records and unread counts
    realtime/       Socket.IO gateway, event authorization
  common/
    errors/         NotFoundError, ForbiddenError, ConflictError, …
    guards/         GQL auth guard
    pipes/          Zod validation pipe
    database/       Drizzle provider and module
  graphql/          schema assembly, formatError
```

The `common/` and `graphql/` directories hold genuinely shared code. If something is only
used by one module, it belongs in that module — a `common/` directory is where unused
abstractions go to die.

## Error flow

Translation happens in exactly one place. This is what keeps business logic decoupled from
the transport layer.

```
  service throws NotFoundError
        │
        ▼
  formatError()  ── in the GraphQL module
        │
        ▼
  GraphQLError with extensions.code
```

| Domain error      | `extensions.code`   | HTTP intent             |
| ----------------- | ------------------- | ----------------------- |
| `NotFoundError`   | `NOT_FOUND`         | 404                     |
| `ForbiddenError`  | `FORBIDDEN`         | 403                     |
| `ConflictError`   | `CONFLICT`          | 409                     |
| Zod parse failure | `VALIDATION_FAILED` | 400, with field details |
| missing identity  | `UNAUTHENTICATED`   | 401                     |
| anything else     | `INTERNAL_ERROR`    | 500                     |

Unrecognized exceptions are logged internally and returned to the client as a generic
`INTERNAL_ERROR`. Stack traces and internal messages never cross the boundary. Resolvers
contain no `try`/`catch` for error translation — that is `formatError`'s job alone.

## Request walkthrough

`query { post(id: "...") }`, as it should be built:

1. **Validation.** The Zod pipe parses `id` before the resolver runs. A malformed id fails
   here as `VALIDATION_FAILED` and never reaches business logic.
2. **Authentication.** The guard resolves the session and attaches the viewer identity to
   the context. Absence is `UNAUTHENTICATED`.
3. **Resolver.** Looks up nothing. Calls `PostsService.getPost(id, viewer)`.
4. **Service.** Applies the visibility rules and calls the repository. Throws
   `NotFoundError` or `ForbiddenError` as appropriate.
5. **Repository.** Runs the Drizzle query and returns rows.
6. **Mapping.** The row is mapped to the GraphQL `Post` type, resolving its author and
   counts through the owning modules' services.

Business logic appears once, in step 4. Everything else is translation.

## Realtime boundary

Socket.IO is a transport, not a domain layer, and it obeys the same rules as GraphQL.

- Connections are authenticated at handshake. An unauthenticated socket is not connected.
- Every inbound event is validated and every subject is authorized — a client may only
  subscribe to, and act on, its own resources.
- A socket never queries the database directly. It calls the same services the resolvers
  call, so authorization cannot diverge between the two transports.
- Events are emitted after the database transaction commits, never before.

## Decision summary

Decisions fall into two groups, and the distinction matters when a decision has to be
revisited: some rest on a rule, others on a preference about unfamiliar technology.

**Chosen for familiarity** — not evaluated on technical merit.

| Decision           | Basis                                     | ADR                                               |
| ------------------ | ----------------------------------------- | ------------------------------------------------- |
| GraphQL as the API | Unfamiliar technology, chosen to learn it | [ADR-0001](adr/ADR-0001-learning-driven-stack.md) |
| Drizzle as the ORM | Unfamiliar technology, chosen to learn it | [ADR-0001](adr/ADR-0001-learning-driven-stack.md) |
| Redis              | Unfamiliar technology, chosen to learn it | [ADR-0001](adr/ADR-0001-learning-driven-stack.md) |
| Better Auth        | Unfamiliar technology, chosen to learn it | [ADR-0001](adr/ADR-0001-learning-driven-stack.md) |

**Restating a rule** — no ADR; these follow from the layering above.

| Decision                      | Basis                                                                       |
| ----------------------------- | --------------------------------------------------------------------------- |
| Domain errors + `formatError` | Resolvers hold no business logic, so error translation cannot live in them. |
| Redis restricted to ephemeral | A second store of record for domain data would be a second source of truth. |
| Repositories only when reused | Otherwise every query gets an abstraction that earns nothing.               |


## Related

- [Scope](../requirements/scope.md)
- [Testing plan](../testing/plan.md)
- [ADRs](adr/README.md)
