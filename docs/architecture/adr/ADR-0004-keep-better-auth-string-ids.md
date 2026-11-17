> **Status:** Accepted
> **Date:** 2026-11-16

# ADR-0004 — Keep Better Auth string IDs; do not adopt UUIDs

## Context

The `user.id` column is `text` and Better Auth generates random, non-sequential string IDs
by default. The question arose whether the auth IDs should be UUIDs (`advanced.database.generateId: "uuid"`),
on the assumption that UUIDs are more secure, more conventional, or better suited as primary keys.

The answer depends on whether there is a functional benefit and on when the cost of changing
would be lowest.

## Decision

Keep Better Auth's default string IDs (`text` columns) for the `user`, `session`, `account`,
and `verification` tables, and use `text` for every foreign key that references them in domain
modules (e.g., `user_profiles.user_id`). Do not adopt UUIDs.

## Alternatives considered

### UUID via `advanced.database.generateId: "uuid"` — rejected because it buys nothing here

UUID v4 provides 122 random bits; Better Auth's default IDs are also random and unpredictable.
Neither is enumerable or sequential, so the security argument does not apply. The remaining
benefits of UUID (native 16-byte storage, cross-system convention, interoperability with
other systems) are not needed: IDs are opaque to the client, and the public identifier will
be `handle`, not the user ID.

The cost is concrete: switching requires regenerating the auth schema, writing a migration,
and — critically — the existing base62 IDs cannot be cast to `uuid`. Any migration would have
to wipe or remap existing rows. There is no functional gain to justify that.

### Mixed ID types (UUID for some tables, serial for others) — rejected as unnecessary complexity

Better Auth supports a `generateId` callback that returns different strategies per table.
This would introduce per-table ID type decisions and complicate foreign keys, with no benefit
for a single-author v1.

## Consequences

- All domain foreign keys that reference `user.id` are `text`. No module may assume a UUID
  type for the user ID.
- The only moment a UUID switch would be cheap is before the first domain foreign key exists.
  Once `user_profiles` (or any other table) references `user.id`, changing the ID type requires
  altering every foreign key column and its data. If UUIDs are ever wanted, that decision must
  be made before the first domain migration, in a separate preparatory change, with an ADR
  recording the reason.
- The public user identifier is `handle` (a profile field), not the auth ID. This is the
  identifier other users and URLs should reference.
- Better Auth's `auth:generate` CLI continues to produce the current `text` schema. No change
  to that workflow.

## Related

- [ADR-0001 — Stack selected to learn unfamiliar technology](ADR-0001-learning-driven-stack.md)
- [ADR-0003 — Better Auth owns its HTTP surface](ADR-0003-better-auth-http-surface.md)
- [Architecture overview — module table](../overview.md)
- [Scope — Core entities](../../requirements/scope.md)
