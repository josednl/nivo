---
name: test-first
description: Use when implementing a behavior change or fixing a bug in nivo, before writing production code. Drives a failing Vitest test at the cheapest layer that can catch the defect.
---

# Test first

Write the test before the production change. The layer rules are in
[`docs/testing/plan.md`](../../../docs/testing/plan.md); use this file as the workflow.

## Choose the layer

| Defect or behavior                          | Test                                    |
| ------------------------------------------- | --------------------------------------- |
| Authorization, business rule, orchestration | Co-located service `*.spec.ts`          |
| Drizzle query, constraint, cascade, rollback | `test/integration/*.integration-spec.ts` |
| Critical user flow through GraphQL          | `test/*.e2e-spec.ts`                    |

Pick the cheapest layer that can catch the defect. Do not pay for an e2e test to catch a service
bug.

## Red

1. Write the smallest test that expresses the behavior. One use case, one spec file, named after
   the operation.
2. Make the failure message name the defect.
3. Run it with `pnpm run test <file>` and confirm it fails for the expected reason, not because
   of a typo or a missing import.

For a bug, reproduce it first and follow `systematic-debugging`; the failing test is the
reproduction.

## Green

1. Make the smallest production change that passes the test.
2. Run the same test and confirm it passes.
3. Do not add unrelated refactors or "while I'm here" changes.

## Refactor

1. Run `pnpm run test`, `pnpm run lint`, and `pnpm run format`.
2. Run `pnpm run typecheck` once the script exists.
3. Update documentation invalidated by the change in the same commit.

## What to cover

- Happy path.
- Each authorization branch: owner, non-owner, anonymous.
- Not-found branch.
- Conflict branch where the operation is not idempotent.
- State left behind when a later step fails, if the method writes more than once.
- Cross-module writes as one operation, including the rollback case.

## Rules

- Unit tests live beside the implementation; integration and e2e tests live under `test/`.
- A test imports another module only through its `index.ts`.
- Use `compose.ts` overrides to fake a collaborating module when the test is not about it.
- Do not test getters, setters, DTO mappings, framework decorators, private methods, or error
  message wording.
- If PostgreSQL, Redis, or the integration test config is missing, do not fake SQL behaviour with
  mocks. Report the blocker or wire the infrastructure in a separate change.
