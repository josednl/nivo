> **Status:** Process defined for a single-author workflow. Four ADRs recorded.
> **Last updated:** 2026-11-02

# Architecture Decision Records

An ADR records a decision and the alternative that lost, in enough detail to survive
forgetting. It exists here because there is nobody else to ask.

Written for one author and one reviewer. The format is deliberately small, because a
process that costs more than the decision is a process that will be skipped.

## When to write one

Write an ADR at the moment the decision is made, and only when reversing it would cost
more than recording it. Concretely, when at least one holds:

- There were two viable options and the choice was not obvious.
- Reversing it later would mean a migration, a rewrite, or a change across modules.
- You can already picture future-you asking why, and not remembering the answer.

**Do not** write an ADR for:

- Anything already settled in [overview.md](../overview.md) or
  [AGENTS.md](../../../AGENTS.md). Link to it instead.
- Library configuration — how to wire up Drizzle migrations, which Redis client to import.
  That is a search, not a decision, and the answer is in the documentation.
- Anything trivially reversible inside a single function.
- A style preference a linter or formatter already enforces.

If writing the ADR feels like more work than making the decision was, the decision did not
need one.

## When not to write one yet

An undecided question has no rejected alternative, so it is not an ADR. It is an open
question, and open questions live where they are topically relevant:

- [Scope: open questions](../../requirements/scope.md#open-questions) — product and domain.
- [Architecture: decision summary](../overview.md#decision-summary) — technical.

## Format

Filename: `ADR-NNNN-short-kebab-case-slug.md`. Numbers are sequential and never reused.

```markdown
> **Status:** Accepted | Superseded by ADR-NNNN
> **Date:** YYYY-MM-DD

# ADR-NNNN — <the decision, as a statement>

## Context

What forced a decision. The constraint, the failure, or the requirement. Facts only, no
preference.

## Decision

What was decided, as a direct commitment in the active voice: "Services throw domain
errors. Resolvers do not catch them."

## Alternatives considered

Each with a real reason for rejection. This section is what makes the ADR worth reading; if
you cannot name what was rejected, there was no decision. One substantive alternative is
enough — the point is to capture the reasoning while it is still available, not to survey
every option. "None" is a valid answer, and worth knowing too.

### <Alternative> — rejected because <reason>

## Consequences

What gets easier, what gets harder, and what new obligation this creates. An ADR listing
only benefits was not a real trade-off.
```

## ADRs

- [ADR-0001](ADR-0001-learning-driven-stack.md) — Stack selected to learn unfamiliar
  technology. Accepted 2026-09-27.
- [ADR-0002](ADR-0002-modular-monolith-hexagonal-lite.md) — Modular monolith, domain-oriented
  modules, hexagonal-lite. Accepted 2026-09-28.
- [ADR-0003](ADR-0003-better-auth-http-surface.md) — Better Auth owns its HTTP surface.
  Accepted 2026-11-02.
- [ADR-0004](ADR-0004-keep-better-auth-string-ids.md) — Keep Better Auth string IDs; do not
  adopt UUIDs. Accepted 2026-11-16.

Deliberately not recorded as ADRs, because each restates a rule already settled in
[overview.md](../overview.md) and [AGENTS.md](../../../AGENTS.md) rather than making an
independent decision: domain errors translated centrally in `formatError`, Redis
restricted to ephemeral data, and repositories only when they provide reuse. If any of
these is ever contested, that contest is what earns it an ADR.

## Related

- [Architecture overview](../overview.md)
- [Scope: open questions](../../requirements/scope.md#open-questions)
- [AGENTS.md](../../../AGENTS.md)

