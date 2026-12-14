> **Status:** Target — domain code now exists for `users/` (profile read and update),
> `posts/` (create, read, update, delete, and feed), `follows/` (follow/unfollow graph and
> public follower/following lists), `likes/` (like/unlike and the count on a post),
> `comments/` (create, list, and delete comments on a post), and `notifications/` (records
> for follow, like, and comment events written in the same transaction as the triggering
> operation; listing, mark-as-read, and unread count).
> The rest of `src/` contains common infrastructure (database, errors, GraphQL), the health
> controller, and the Better Auth integration (persistence, guards, context, `me` query).
> **Last updated:** 2026-12-12

# Scope — nivo v1

Defines what the first version of the product does, and what it deliberately does not.
Anything not listed under [In scope](#in-scope-v1) is not a v1 feature.

## Purpose

A social media application where users authenticate, publish posts, follow each other,
interact through likes and comments, and receive notifications about that activity in
real time.

## Actors

| Actor         | Can do                                                                |
| ------------- | --------------------------------------------------------------------- |
| Anonymous     | Read public content.                                                  |
| Authenticated | Everything anonymous can do, plus publish, follow, like, and comment. |
| Moderator     | Out of scope for v1. See [Out of scope](#out-of-scope-v1).            |

There is no role system in v1. Authorization is binary: you are either the owner of a
resource or you are not. Adding roles is a v2 concern.

## Core entities

| Entity         | Purpose                                  | Key relationships                                     |
| -------------- | ---------------------------------------- | ----------------------------------------------------- |
| `User`         | Identity and public profile.             | Owns many `Post`, `Comment`; source of many `Follow`. |
| `Session`      | An authenticated session.                | Belongs to one `User`.                                |
| `Post`         | A piece of authored content.             | Belongs to one `User` (the author).                   |
| `Follow`       | A **directed** edge between two users.   | `follower` → `following`, unique per pair.            |
| `Like`         | A user's reaction to a post.             | Unique per (`User`, `Post`) pair.                     |
| `Comment`      | A reply to a post.                       | Belongs to one `Post` and one `User`.                 |
| `Notification` | A record that something happened to you. | Recipient `User`, plus an actor and a target entity.  |

`Session` is owned by the authentication layer (Better Auth) and is exposed to the rest of
the application only as a resolved identity. The other tables are the application's own.

## Invariants

These are the rules that must hold everywhere. They are called out separately because they
are the parts most likely to drift between features.

- A `Follow` edge is directed: following is not symmetric.
- A (`follower`, `following`) pair is unique — following twice is a no-op, not a duplicate row.
- A user cannot follow themselves.
- A (`User`, `Post`) pair can be liked at most once; liking twice is idempotent.
- A user may like their own post (see Decisions).
- A `Notification` is addressed to exactly one recipient, never to the actor who caused it.
- Deleting a post deletes its dependent `Like` and `Comment` rows in the same operation.

## In scope (v1)

**Authentication** — registration, login, logout, and session resolution. Handled by
Better Auth; the application reads the resulting identity, it does not reimplement password
hashing or storage.

**Profiles** — display name, handle, and bio. Readable by anyone, editable only by the owner.

**Posts** — create, read, update, and delete. Hard delete (no soft delete, no draft state,
no editing history).

**Follow graph** — follow and unfollow, follower and following lists, and a follower's feed.

**Likes** — like and unlike a post, with a count on the post.

**Comments** — create, list, and delete a comment on a post. Flat: comments do not nest.

**Feed** — a chronological list of posts from the users the viewer follows. Reverse
chronological by creation time, no ranking, no personalization, no pagination cursor beyond
a simple offset/limit.

**Notifications** — persisted records for follow, like, and comment events, with a read
flag and an unread count.

**Realtime** — push notifications and like counts to connected clients over Socket.IO.
Clients are authenticated and every event is authorized server-side.

**API surface** — GraphQL, exposed for both queries and mutations. REST exists only for the
health check, at `src/app.controller.ts` outside `modules/`, because a load balancer cannot
speak GraphQL. A domain operation does not get a REST endpoint.

## Out of scope (v1)

Listed explicitly so that growth is a decision rather than an accident.

| Excluded                        | Why deferred                                                                |
| ------------------------------- | --------------------------------------------------------------------------- |
| Direct messages                 | Requires realtime presence, delivery state, and read receipts.              |
| Threaded / nested comments      | Needs a materialized path or recursive CTE; flat is enough to start.        |
| Media upload and transformation | Object storage, content-type sniffing, and CDN are separate systems.        |
| Algorithmic feed ranking        | Needs behavioral data v1 does not produce.                                  |
| Search                          | Postgres full-text first; a search engine only when it proves insufficient. |
| Moderation and reporting        | Requires a role model and an audit trail.                                   |
| Email delivery                  | Notifications are in-app only in v1.                                        |
| Account deletion                | Cascades, retention windows, and soft deletes are a separate design.        |
| Private accounts / follow requests | v1 uses immediate follow; approval flows and visibility states are a v2 concern. |

## Decisions

Recorded here rather than as ADRs because each is reversible inside a single module.

- **Self-like:** allowed. v1 has no roles or moderation, so like/unlike stays symmetric and needs no extra authorization branch. A user may like their own post. Revisit if gamification or moderation lands.
- **Commenting on a post you cannot see:** returns `NOT_FOUND`, never `FORBIDDEN`, to avoid leaking the existence of the target. `FORBIDDEN` is reserved for ownership violations on visible resources. See [Error flow](../architecture/overview.md#error-flow).
- **Liking a post you cannot see:** returns `NOT_FOUND`, never `FORBIDDEN`, to avoid leaking the existence of the target.
- **Like count:** exposed as `Post.likeCount` on the post and returned by the `like`/`unlike` mutations.
- **Comment list ordering:** oldest first (`createdAt` ascending, tie-break `id`); flat in v1. No "featured" or ranked ordering — ranking is out of scope.
- **Feed ordering:** reverse chronological (`createdAt` descending, tie-break `id` descending), simple offset/limit only. No ranking, no personalization, no cursor pagination.
- **Notification target and self-actions:** a `follow` notification targets the followed user; `like` and `comment` notifications target the post author, referenced by `post_id`. The recipient is never the actor, so liking or commenting on your own post does not create a notification.
- **Post deletion removes its notifications:** `deletePost` deletes a post's notifications in the same transaction as the post, since `notifications.post_id` has no foreign key (avoiding a module import cycle).
- **Notification list ordering:** newest first (`createdAt` descending, tie-break `id` descending), offset/limit only, consistent with the feed and comment lists.
- **Notifications are private:** listing, unread count, and mark-as-read are scoped to the recipient. Marking a notification owned by another user returns `NOT_FOUND` to avoid leaking its existence (consistent with the like/comment visibility rule).
- **Mark-as-read is idempotent:** marking an already-read notification is a no-op; mark-all affects only the viewer's unread notifications.

## Open questions

None currently. New questions are added here until they graduate to a decision or an ADR.

## Related

- [Architecture overview](../architecture/overview.md)
- [Testing plan](../testing/plan.md)
