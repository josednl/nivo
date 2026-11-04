> **Status:** Accepted
> **Date:** 2026-11-02

# ADR-0003 — Better Auth owns its HTTP surface

## Context

Better Auth persists users and sessions and exposes its operations as HTTP endpoints under
`/api/auth/*`. The application's rule is that domain operations are GraphQL and REST exists
only for the health check. The authentication provider therefore needs an explicit exception,
and the way its handler is mounted has consequences for body parsing, guards, and error translation.

## Decision

Mount Better Auth's Node handler directly on the Express instance at `/api/auth/*splat`, before
NestJS body parsers, and re-register the JSON and URL-encoded parsers afterwards. The provider's
endpoints are transport owned by Better Auth, not a domain REST surface. The auth instance is
wrapped in `AuthModule` and exposed through the `AUTH` token for the guard and context work that follows.

## Alternatives considered

### A GraphQL wrapper around Better Auth — rejected because it reimplements the provider's transport

Exposing registration and login as GraphQL mutations would require translating every Better Auth
request and response, including cookies and session headers. The provider already defines that
contract; a second representation would drift from it and add no domain value.

### `@thallesp/nestjs-better-auth` — rejected because it preempts the guard and error design

The community package registers a global `AuthGuard` and its own decorators. Its exception shape
would bypass the centralized `formatError` mapping that clients rely on. The package can be
reconsidered if the custom guard becomes a maintenance burden.

### Mounting through a Nest controller — rejected because it adds a layer for no gain

A catch-all controller would still need the raw request stream and would have to delegate to the
same Node handler, adding routing and raw-body handling without changing behavior. Mounting on
the Express instance is smaller and keeps the provider's contract intact.

## Consequences

The application has one deliberate REST exception besides health, and it is documented as
provider transport rather than a domain API. `main.ts` and the e2e suite share `createApp()` so
the handler order is defined once. Any future middleware that needs the raw request body must be
registered before the parsers as well. GraphQL and the health endpoint are verified after the
body-parser change so the exception cannot silently break them.

## Related

- [Architecture overview](../overview.md)
- [Scope](../../requirements/scope.md)
- [Testing plan](../../testing/plan.md)
