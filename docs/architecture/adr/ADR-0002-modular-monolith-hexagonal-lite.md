> **Status:** Accepted
> **Date:** 2026-09-28

# ADR-0002 — Modular monolith, domain-oriented modules, hexagonal-lite

## Context

NestJS scaffolds with modules organized by technical layer — all controllers together, all
services together, all repositories together. That default was never examined, and it
degrades as the domain grows: likes and comments end up in the same service, a post's rules
get split across whatever files happen to touch it, and locating the behavior for one entity
means searching the whole tree.

Two questions follow. Where do the cuts go — by technical layer or by business domain? And
inside a module, how deep does the layering go, and what actually enforces the boundary
between two of them?

The second question has a smaller copy of itself inside every module: given a set of
operations, how many classes hold them. A class that accumulates every operation a module
ever needs tells you nothing about whether those operations belong together, because its
size tracks the module's history rather than its cohesion. That is the god-file failure mode,
and it is why the decision below fixes the granularity by convention instead of leaving it
to judgment.

## Decision

**A modular monolith, with modules cut by business domain, and a four-layer hexagonal split
inside each module.**

```
src/modules/<domain>/
  domain/            optional — pure rules and domain errors, no I/O
  application/       one service per use case, authorization, orchestration
  infrastructure/    Drizzle repositories, schema
  presentation/      resolvers, Zod schemas, gateways
  <domain>.module.ts @Module — production composition
  index.ts           public API — the only thing other modules may import
  compose.ts         test assembly with overrides; never exported from index.ts
```

Three terms, and the third is bounded. "Hexagonal-lite" means the folder structure is
canonical but **there are no ports**: `domain/` declares no `IPostRepository`, and
`application/` imports the concrete Drizzle repository. A port appears only when a second
implementation or a test double earns it. `domain/` does not import NestJS;
`application/` does, because its services are `@Injectable()` classes.

A use case is one operation, so it is one file: `create-post.service.ts` holding
`CreatePostService`. The name follows NestJS convention, which keeps the CLI's generators
useful. A service is never a bag of unrelated operations, and there is no second layer
between the resolver and the work — the use-case service _is_ the work.

This is the one place where a convention is applied uniformly to all eight modules, while
depth below stays asymmetric. Those are two different dimensions, and the difference is the
point: **uniform where the answer requires no judgment, earned where it does.** Service
granularity has one right answer and is cheap to follow, so it is not left to taste. Folder
depth depends on whether a module has an invariant to protect, so it is decided per module.
A codebase that is uniform everywhere is lazy, and one that varies without a reason is
inconsistent; only the reason makes it readable.

**Depth is asymmetric, on purpose.** `follows/` is the one module with a domain rule
(a user cannot follow themselves) captured in `domain/errors/self-follow.error.ts`, but
it otherwise stays flat: `application/follow.service.ts` holds all four operations, and
the remaining invariants (unique (`follower`, `following`) pair, cascades on both sides,
self-follow prohibition) are enforced by SQL constraints (primary key, foreign keys with
`ON DELETE CASCADE`, and a `CHECK (follower_id <> following_id)` constraint). Every
other module uses the four base folders with no sub-folders.

The full tactical layout (`domain/entities/`, `domain/value-objects/`, multiple
application services) is the promotion target for `follows/`; it is earned when a new
aggregate-level invariant appears that a single rule or SQL constraint cannot protect.
Until then, the flat structure is the intended architectural form.

**Where the entry points live.** NestJS has three decorators that start a class, and this
architecture uses two of them inside a module and one outside it. `@Resolver()` and
`@WebSocketGateway()` live in `<module>/presentation/`. `@Controller()` appears exactly
once, at `src/app.controller.ts`, and serves the health endpoint. REST exists for that
reason alone — a load balancer cannot speak GraphQL. A domain operation is GraphQL, and
giving it a REST route as well would be a second way to express the same rule, which is
exactly the kind of duplication that drifts. The health controller sits outside `modules/`
because it answers for the process rather than for any module's data, so a module's
`presentation/` folder holds resolvers and gateways and never a controller.

**The boundary.** A module imports only from another module's `index.ts` — never its
repository, never its tables. Cross-module writes share one Drizzle transaction: every
repository signature takes an optional transaction handle, and the orchestrating module —
the one that owns the user-facing operation — opens and commits it. There is no outbox and
no event bus between modules.

## Alternatives considered

### NestJS's technical-layer default — rejected because it does not scale with the domain

The scaffold's structure, left alone. It is the default because it is fastest to start, not
because it stays good. `social/` would accumulate likes and comments together, and locating
the rules for one entity means searching the whole tree. This was the status quo and it was
never chosen on its merits.

### Microservices — rejected on cost, at every level

Extracting services would add a network boundary, a deployment story, distributed tracing,
and eventual consistency, to a project with no infrastructure and one author. Also the
obvious way to spend the learning budget recorded in [ADR-0001](ADR-0001-learning-driven-stack.md)
on operational problems instead of on the stack itself.

### Full hexagonal with ports — rejected because it contradicts an existing rule

The canonical pattern pairs every repository with an interface and a Drizzle implementation.
`AGENTS.md` already says repositories exist only when they provide real separation or reuse,
and an interface with one implementation provides neither. This was the most serious
alternative, and it was rejected specifically on that rule — the failure mode of "hexagonal"
without a bound is a codebase full of ports nothing needs.

### DDD tactical uniformly across all modules — rejected as ceremony without aggregates

Applying the full layout to all eight modules produces 88 directories — more than the
application itself will have files. Critically, no module has an aggregate invariant today
that justifies the full layout; `follows/` has a single self-follow rule plus SQL
constraints, which a flat structure plus `domain/errors/` handles adequately. A value
object is only meaningful once there is an invariant it protects, so empty
`value-objects/` folders would add ceremony without value.

The learning argument for DDD tactical is real and was not dismissed. It is met differently:
one worked example rule, in the one module that has it (`follows/` self-follow), plus a
promotion rule for the rest. Learning an aggregate from a folder layout teaches the
structure; learning it from an invariant teaches the concept.

## Consequences

**"Hexagonal-lite" is a load-bearing architectural constraint, and its definition must remain coupled to the term.**
The term "hexagonal" conventionally implies the introduction of ports and adapters. Therefore, every occurrence of
"hexagonal-lite" should explicitly preserve the intended exclusions; otherwise, the architecture may progressively
drift toward a full ports-and-adapters implementation.

**The promotion rule preserves intentional structural asymmetry.** Without an explicit promotion criterion, the
reduced structure of follows/ may be interpreted as an inconsistency that should be normalized. A module is promoted
to the full layout only when its domain introduces an invariant that requires aggregate-level protection. Until that
condition exists, the simpler module structure remains the intended architectural form.

**One service per use case costs roughly four times the service files.** Eight modules with
one service each is about 16 files once tests are counted; one service per operation is
closer to 60, because `posts/` alone has six operations. Each of those files carries a DI
declaration and a test file of its own, and the barrel at `index.ts` grows to export the
whole set. That is the price paid, not an oversight, and it buys a class whose size is
bounded by one operation rather than by the module's history.

**compose.ts` is an architectural convention, and partial adoption of a convention provides less value than
either consistent adoption or its deliberate omission.** A module whose tests construct its dependencies
inline does not derive a meaningful benefit from a dedicated composition file. The file is justified only
when it centralizes dependency assembly and test-specific overrides in a way that the default flat structure
does not provide.

**Four layers, not three, is the practical change.** Every request now crosses presentation,
application, and infrastructure, and the walkthrough in
[the overview](../overview.md) was rewritten to match.

## Related

- [Architecture overview](../overview.md)
- [ADR-0001](ADR-0001-learning-driven-stack.md)
- [AGENTS.md](../../../AGENTS.md)
