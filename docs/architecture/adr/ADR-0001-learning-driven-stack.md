> **Status:** Accepted
> **Date:** 2026-09-27

# ADR-0001 — Stack selected to learn unfamiliar technology

## Context

The project had just been initialized. No domain code existed, and the stack was chosen
before any requirement was implemented, so there was no evidence yet on which any tool
would prove a good fit.

The decisive fact: the prescribed technologies were selected because they were
**unfamiliar**, not because they had been evaluated as the best fit for a social media
backend. This is a legitimate reason to choose a stack, and a common one for a project
whose purpose includes learning. It is recorded here because it changes how the
architecture should be read, and because it is not visible anywhere else in the repository.

These technologies in the stack are unfamiliar: NestJS, GraphQL, Better Auth, Drizzle and Redis. Familiar are TypeScript, Node.js,
PostgreSQL, and pnpm.

## Decision

Build v1 on the prescribed stack as written in `AGENTS.md`, on the basis of learning it
rather than on an assessment of technical merit.

Individual tools are not defended on their merits in this ADR. When one is revisited, it
should be judged on the evidence available at that time, not on the fact that it is
already here.

## Alternatives considered

### A stack of already-familiar tools — rejected because it would have taught nothing

The opposite approach: build with known tools, and treat the project purely as a product.
This would have shipped faster. It was rejected because the learning is the point.

### Evaluating each tool on merit first — rejected because it optimizes the wrong objective

A formal evaluation would likely have landed on a similar set: these are mainstream tools
with genuine strengths. But it optimizes for the best tool today rather than for the
capability the project is meant to build. Recorded because it is the alternative most likely to be
mistaken for the one actually taken.

## Consequences

**Tests have a higher-than-usual architectural relevance.** In a learning-oriented project, tests 
serve as a verification mechanism and also as an explicit representation of system intent 
and expected behavior. Therefore, the conventions defined in docs/testing/plan.md are considered 
part of the project's engineering design rather than boilerplate.

**Learning objectives should determine the sequencing of work rather than drive parallelization.** When working 
with an unfamiliar technology stack, introducing one concern at a time enables clearer isolation of concepts, 
behaviors, and failure modes. Introducing additional unfamiliar concerns—such as load testing, media uploads, 
or caching—while a feature is still being understood increases cognitive and technical complexity without necessarily 
increasing learning value. This can make it more difficult to identify the source of problems and to establish a 
clear understanding of the underlying architecture.

## Related

- [Architecture overview](../overview.md)
- [AGENTS.md](../../../AGENTS.md)
- [Scope](../../requirements/scope.md)
