> **Status:** Target — six domain modules exist: `users/` (profile read and update),
> `posts/` (create, read, update, delete, and feed), `follows/` (follow/unfollow graph),
> `likes/` (like/unlike and the count on a post), `comments/` (create, list, and delete
> comments on a post), and `notifications/` (records for follow, like, and comment events,
> written in the same transaction as the triggering operation; listing, mark-as-read, and
> unread count are pending for Phase 5 Task 2).
> The rest of `src/` contains common infrastructure (database, errors, GraphQL), the health
> controller, and the Better Auth integration (persistence, guards, context, `me` query).
> **Last updated:** 2026-12-12

# Architecture overview

A modular monolith, with modules cut by business domain, and a four-layer hexagonal-lite
split inside each module. This document defines those terms, the layout they produce, and
the boundary between modules. The structure is a target, not a description of current code.

## The shape

Three decisions, each with a distinct reason to change your mind:

- **Modular monolith** — one deployable, modules separated in code rather than by network.
  See [Modules in one process](#modules-in-one-process).
- **Domain-oriented modules** — one module per business domain, not per technical layer.
  See [Module boundaries](#module-boundaries).
- **Hexagonal-lite** — the layer split is canonical, the ports are not.
  See [What hexagonal-lite means here](#what-hexagonal-lite-means-here).

The reasoning, including the alternatives that were rejected, is in
[ADR-0002](adr/ADR-0002-modular-monolith-hexagonal-lite.md).

## The modules

Eight modules, one per business domain. A module earns its place by owning something a
resolver cannot answer on its own; `notifications/` earns it because unread counts have
rules about what a viewer may see, not just rows to list.

| Module           | Owns                                              | Shape                                                                   |
| ---------------- | ------------------------------------------------- | ----------------------------------------------------------------------- |
| `auth/`          | registration, login, session resolution           | Better Auth delegates persistence; the module wraps it. Owns the identity table (`user`), one of the owner tables another module may reference (with `posts.posts` being the other), through its `index.ts`. |
| `users/`         | profile read and update                           | one row per user, no aggregate; `user_profiles` references the identity table in `auth/` with `ON DELETE CASCADE`. |
| `posts/`         | post lifecycle and the feed queries               | five operations shipped (create, read, update, delete, feed); feed asks `follows/` for the viewer's followed author IDs via `index.ts` (cross-module read), then queries its own `posts` table; exports its `posts` table through `index.ts` so dependent modules (`likes/`, `comments/`) can declare foreign keys with cascade |
| `follows/`       | the follow graph                                  | flat layout; `domain/errors/self-follow.error.ts` for the self-follow rule; SQL constraints (PK, FKs with `ON DELETE CASCADE`, CHECK) enforce the remaining invariants |
| `likes/`         | like, unlike, and the count on a post             | one row per (`user`, `post`)                                            |
| `comments/`      | creating, listing, deleting comments on a post    | flat in v1; threading is deferred                                       |
| `notifications/` | notification records, unread counts, mark-as-read | driven by `follows/`, `likes/`, and `comments/`                        |
| `realtime/`      | gateway, event authorization, fan-out             | no tables, so no `infrastructure/`                                      |

## Layers

`presentation/` and `infrastructure/` are both adapters, and both depend inward. Only
`application/` and `domain/` contain decisions.

```
  PRESENTATION              INFRASTRUCTURE
  resolvers                 Drizzle repositories
  Zod schemas               schema · migrations
  gateways                  external services
        │                          │
        │ validated input          │ rows
        ▼                          ▼
  ┌─────────────────────────────────────────┐
  │  APPLICATION                            │
  │  One service per use case               │
  │  Authorization · orchestration          │
  └───────────────────┬─────────────────────┘
                      │
  ┌───────────────────▼─────────────────────┐
  │  DOMAIN              (optional)          │
  │  Pure rules · domain errors             │
  │  No NestJS. No Drizzle. No I/O.         │
  └─────────────────────────────────────────┘

  POSTGRESQL  ── SQL ──▶  infrastructure/
  REDIS      ── ephemeral only: cache, rate limits, queues, realtime fan-out
```

`domain/` is optional and is not a layer to fill in. A module with no pure rules and no
errors of its own has no `domain/` folder. See
[Structure of a module](#structure-of-a-module).

## What hexagonal-lite means here

The folder structure is canonical. The dependency inversion is not, and the difference is
the whole point of the qualifier.

**Not in scope:**

- **No port interfaces.** `domain/` declares no `IPostRepository`.
  `application/` imports the concrete Drizzle repository from `infrastructure/`. A port
  appears only when a second implementation or a test double earns it — which is what
  "repositories exist only when they provide real separation or reuse" means here.
- **No framework-free application layer.** `domain/` does not import NestJS.
  `application/` does, because its services are `@Injectable()` classes.
- **No aggregates by default.** Only where an invariant justifies one. See
  [Structure of a module](#structure-of-a-module).

## The rules that follow from this

- **One use case, one service, one file.** `create-post.service.ts` holds `CreatePostService`
  and does one operation. No service accumulates unrelated operations, and no second layer
  goes between the resolver and the work — the use-case service _is_ the work.
- **Resolvers and gateways contain no business logic.** They map input to a service call and
  the result to the response shape.
- **No database access outside `infrastructure/`.** No Drizzle query in a resolver, in a
  service, or in a gateway.
- **Database rows are never exposed through the API.** They are mapped to GraphQL object
  types. This keeps the schema stable when the database schema changes.
- **Services throw domain errors**, never `GraphQLError`. See [Error flow](#error-flow).
- **Repositories exist only when they provide real separation or reuse.** A single query
  used in one place does not get a repository. Default to inlining the query.

### Where the three entry points live

NestJS has three decorators that start a class, and this architecture uses two of them
inside `modules/` and one outside:

| Decorator             | Lives in                 | Carries                               |
| --------------------- | ------------------------ | ------------------------------------- |
| `@Resolver()`         | `<module>/presentation/` | queries and mutations                 |
| `@WebSocketGateway()` | `<module>/presentation/` | realtime events                       |
| `@Controller()`       | `src/app.controller.ts`  | the health endpoint, and nothing else |

**REST exists here only for the health check and the authentication provider.** A domain
operation is GraphQL; there is no parallel REST surface to keep in step, and adding one would
be a second way to express the same rule — which is exactly the kind of duplication that
drifts. Health is the exception because a load balancer cannot speak GraphQL. Better Auth
owns its own HTTP endpoints under `/api/auth/*`; they are provider transport, not a domain
REST surface. See [ADR-0003](adr/ADR-0003-better-auth-http-surface.md).

That controller sits at the root of `src/`, outside `modules/`, because it belongs to no
domain. It answers for the process, not for any module's data, so putting it in a module
would give it a home it does not have. The practical effect is that a module's
`presentation/` folder contains resolvers and gateways, and never a controller.

## Structure of a module

The base layout, and the only layout a module gets by default:

```
src/modules/posts/
  application/
    create-post.service.ts
    get-post.service.ts
  infrastructure/
    posts.repository.ts
    posts.schema.ts
  presentation/
    posts.resolver.ts
    posts.types.ts
    create-post.zod.ts
  posts.module.ts
  index.ts
  compose.ts
```

`posts/` has six operations; two are shown, to keep the shape visible. The rule does not
change with the count — the sixth operation is a sixth file, not a seventh method on the
fifth.

**Three files, three jobs, and the third is the one that gets confused:**

| File            | Job                                                                |
| --------------- | ------------------------------------------------------------------ |
| `<x>.module.ts` | `@Module` — production composition, owned by NestJS                |
| `index.ts`      | The module's public API. What another module is allowed to import. |
| `compose.ts`    | Test assembly with overrides. Not exported from `index.ts`.        |

`compose.ts` exists so integration tests do not each repeat the same
`Test.createTestingModule` block. It is **not** a second composition root for production —
the `@Module` decorator is read by NestJS to build its container, and moving that wiring
elsewhere leaves two competing roots.

### Two rules that keep folders honest

- **No `domain/` without something to put in it.** Pure rules or module-specific domain
  errors, and nothing else. A module without them does not create the folder.
- **A folder holding one file is probably a file.** Splitting is a statement that the
  contents are separate concerns. A single file is not a concern.

### Depth is earned, not uniform

A module gains the full DDD tactical layout when it has an invariant an aggregate should
protect:

```
src/modules/follows/
  domain/
    errors/self-follow.error.ts
  application/follow.service.ts
  infrastructure/
    follows.repository.ts
    follows.schema.ts
  presentation/follows.resolver.ts
  follows.module.ts
  index.ts
  compose.ts
```

`follows/` is flat today: the only domain rule is "a user cannot follow themselves," which
lives in `domain/errors/self-follow.error.ts`. The remaining invariants — a unique
(`follower`, `following`) pair, cascades on both sides, and the self-follow prohibition —
are enforced by SQL constraints (primary key, foreign keys with `ON DELETE CASCADE`, and a
`CHECK (follower_id <> following_id)` constraint). The full tactical layout
(`domain/entities/`, `domain/value-objects/`, multiple application services) is the
promotion target: it is earned when `follows/` gains an aggregate-level invariant that a
single rule or SQL constraint cannot protect. Until then, the flat structure is the
intended architectural form, and the asymmetry is deliberate.

## Module boundaries

Modules communicate through exported services and nothing else.

```ts
// src/modules/posts/index.ts — the public API
export { CreatePostService } from './application/create-post.service.js';
export { GetPostService } from './application/get-post.service.js';
export { PostsResolver } from './presentation/posts.resolver.js';
// PostsRepository is absent: nobody outside posts needs it.
```

**Cross-module writes share one transaction.** Adding a comment writes in `comments/` and
notifies in `notifications/`. Both happen in a single Drizzle transaction, opened by the
module that owns the user-facing operation:

```
resolver
  └─▶ comments.AddCommentService.add()    ← opens the transaction
        ├─▶ comments repository            (tx)
        └─▶ notifications service          (same tx)
```

Every repository signature takes an **optional transaction handle**. Called with one, it
joins the caller's transaction; called without one, it opens its own. The orchestrating
module commits. All of it succeeds or none of it does.

`notifications/` puts this into practice: `follows/`, `likes/`, and `comments/` open the
transaction in their owning module, write the edge/like/comment, and call
`notifications/` within the same transaction. Deleting a post also removes its
notifications in that same transaction (`deletePost`), since `notifications.post_id` has
no foreign-key constraint: importing `posts/` into `notifications/` would create a module
import cycle (`posts` → `follows` → `notifications` → `posts`), so `post_id` is stored as
a plain indexed column and cleaned up by the owning module instead of by cascade.

**Cross-module reads** follow the same boundary: they call the other module's exported
service and nothing else. The `feed` query in `posts/` asks `follows/` for the viewer's
followed author IDs through `follows/index.ts`, then queries its own `posts` table. No
module reaches into another module's repository or tables. Reads are not wrapped in the
triggering module's transaction; if a feed needs to read and write together, the write
module opens the transaction and the read joins it.

**Cross-module foreign keys.** A dependent table (`likes`, `comments`) may reference an owner
table (`user` in `auth/`, `posts` in `posts/`) solely to declare a foreign key with cascade,
imported through the owner module's `index.ts`. This is the only table-level coupling allowed
and is used to enforce invariants (for example, deleting a post cascades its likes). No module
queries or writes another module's table outside its own services.

## Modules in one process

A modular monolith is one deployable and one address space. That is a permission, not a
limitation:

- Modules call each other **in-process and synchronously**. There is no HTTP, gRPC, or
  message broker between them.
- Do not introduce a network boundary to decouple two modules. Extraction into services is
  a separate decision with its own ADR, not a way of tidying a large module.
- Shared infrastructure — the Drizzle provider, the auth guard, the error classes — lives
  in `common/`. If something is used by one module, it belongs to that module; a `common/`
  directory is where unused abstractions go to die.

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

Database unique violations (Postgres `23505`) are mapped to `CONFLICT` in the same place,
including races that bypass a service-level pre-check. Foreign key violations (Postgres
`23503`) from client-supplied target references (a missing post) are translated to
`NOT_FOUND` by the owning service; internal foreign keys (for example notification
recipient and actor) are protected by invariants and should not occur. Unrecognized
exceptions are logged
internally and returned to the client as a generic `INTERNAL_ERROR`. Stack traces and internal
messages never cross the boundary. Resolvers contain no `try`/`catch` for error translation —
that is `formatError`'s job alone.

Errors Apollo raises before a resolver runs (parse or validation) keep their `GRAPHQL_*`
code; they are request errors, not application errors, and are not remapped. Better Auth
endpoints under `/api/auth/*` return the provider's own error responses; they are provider
transport and sit outside this GraphQL error flow. See [ADR-0003](adr/ADR-0003-better-auth-http-surface.md).

Module-specific domain errors live in that module's `domain/errors/` and are mapped in the
same central place; they are not translated where they are thrown.

## Request walkthrough

`query { post(id: "...") }`, across the four layers:

1. **`presentation/` — validation.** The Zod schema in `presentation/` parses `id` before
   the resolver runs. A malformed id fails here as `VALIDATION_FAILED` and never reaches
   business logic.
2. **`presentation/` — resolver.** Looks up nothing. Calls `GetPostService.get(id)` with no
   viewer: reads are public in v1, so there is no guard on this operation.
3. **`application/` — use-case service.** The only layer holding a decision. Throws
   `NotFoundError` when the row is missing. No visibility rule applies in v1 (private
   accounts are out of scope), so there is no `ForbiddenError` on read.
4. **`infrastructure/` — repository.** Runs the Drizzle query and returns the row.
5. **Back to `presentation/` — mapping.** The row is mapped to the GraphQL `Post` type.

`domain/` is absent from this walkthrough because `getPost` has no pure rule to consult. On
a call that does — `follows/` deciding whether an edge is legal — step 3 is preceded by a
`domain/` call that takes plain data and returns a decision, with nothing else in scope.
Mutating operations (`createPost`, `updatePost`, `deletePost`) carry an `AuthGuard` and
check ownership in their service; `updatePost` and `deletePost` throw `ForbiddenError` for a
non-author and `NotFoundError` for a missing row.

## Realtime boundary

Socket.IO is a transport, not a domain layer, and it obeys the same rules as GraphQL. Its
files live in `realtime/presentation/`, its authorization in `realtime/application/`.

- Connections are authenticated at handshake. An unauthenticated socket is not connected.
- Every inbound event is validated and every subject is authorized — a client may only
  subscribe to, and act on, its own resources.
- A gateway never queries the database directly. It calls the same services the resolvers
  call, so authorization cannot diverge between the two transports.
- Events are emitted after the database transaction commits, never before.

A module with no tables of its own — `realtime/` — has no `infrastructure/` folder. That is
the layout working, not an omission.

## Decision summary

Decisions fall into two groups, and the distinction matters when one has to be revisited:
some rest on a rule, others on a preference about unfamiliar technology.

**Chosen for familiarity** — not evaluated on technical merit.

| Decision           | Basis                                     | ADR                                               |
| ------------------ | ----------------------------------------- | ------------------------------------------------- |
| GraphQL as the API | Unfamiliar technology, chosen to learn it | [ADR-0001](adr/ADR-0001-learning-driven-stack.md) |
| Drizzle as the ORM | Unfamiliar technology, chosen to learn it | [ADR-0001](adr/ADR-0001-learning-driven-stack.md) |
| Redis              | Unfamiliar technology, chosen to learn it | [ADR-0001](adr/ADR-0001-learning-driven-stack.md) |
| Better Auth        | Unfamiliar technology, chosen to learn it | [ADR-0001](adr/ADR-0001-learning-driven-stack.md) |

**Restating a rule** — no ADR; each follows from the layering above.

| Decision                      | Basis                                                                                   |
| ----------------------------- | --------------------------------------------------------------------------------------- |
| Domain errors + `formatError` | Resolvers hold no business logic, so error translation cannot live in them.             |
| Redis restricted to ephemeral | A second store of record for domain data would be a second source of truth.             |
| Repositories only when reused | Otherwise every query gets an abstraction that earns nothing. With no ports by default. |

**Cost and structure** — the module layout.

| Decision                          | Basis                                                                                                                 | ADR                                                         |
| --------------------------------- | --------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| Modular monolith                  | One process; a network boundary is a separate decision, not a cleanup task.                                           | [ADR-0002](adr/ADR-0002-modular-monolith-hexagonal-lite.md) |
| Modules cut by domain             | The technical-layer default gets worse as the domain grows.                                                           | [ADR-0002](adr/ADR-0002-modular-monolith-hexagonal-lite.md) |
| Hexagonal-lite, no ports          | An interface with one implementation provides neither separation nor reuse.                                           | [ADR-0002](adr/ADR-0002-modular-monolith-hexagonal-lite.md) |
| DDD depth only where earned       | A value object is only meaningful once there is an invariant it protects.                                             | [ADR-0002](adr/ADR-0002-modular-monolith-hexagonal-lite.md) |
| One service per use case          | A class that accumulates operations becomes a god-file, and its size says nothing about whether they belong together. | [ADR-0002](adr/ADR-0002-modular-monolith-hexagonal-lite.md) |
| Better Auth owns its HTTP surface | The provider defines its request/response contract; a GraphQL wrapper would reimplement it.                           | [ADR-0003](adr/ADR-0003-better-auth-http-surface.md)        |

## Related

- [ADR-0002 — the module layout decision](adr/ADR-0002-modular-monolith-hexagonal-lite.md)
- [Scope](../requirements/scope.md)
- [Testing plan](../testing/plan.md)
- [ADRs](adr/README.md)
