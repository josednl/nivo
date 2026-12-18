# Roadmap — nivo

> **Status:** Target roadmap  
> **Last updated:** 2026-12-12
> **Scope:** Reference [docs/requirements/scope.md](requirements/scope.md) and [docs/architecture/overview.md](architecture/overview.md).
> **Note:** This is a high-level guide. Follow [AGENTS.md](../AGENTS.md), [architecture/overview.md](architecture/overview.md) and [testing/plan.md](testing/plan.md) for detailed rules.

---

## Execution Plan

### Phase 1: Local infrastructure & database setup

**Goal:** Establish local development dependencies and configure data access layer.

- [x] Run Postgres and Redis via Docker Compose.
- [x] Configure ORM integration (Drizzle) and migration execution workflow.

**Exit criteria:** The application can run queries and execute migrations against the local infrastructure. Redis runs as a container only at this stage; the application-side client is wired in [Phase 6](#phase-6-realtime-layer).

---

### Phase 2: Architecture base & static quality

**Goal:** Prepare application scaffolding and establish development guardrails.

- [x] Implement central error handling and GraphQL integration.
- [x] Configure static analysis (`typecheck`) and base testing scripts.

**Exit criteria:** Core error mapping works, GraphQL endpoint responds, and quality scripts pass.

---

### Phase 3: Identity & authentication

**Goal:** Manage user identity and access control across API routes.

- [x] Integrate authentication provider (Better Auth) with database persistence.
- [x] Implement authentication guards and GraphQL context resolution.

**Exit criteria:** Users can authenticate, and protected resources validate active sessions.

---

### Phase 4: Core domain capabilities

**Goal:** Implement fundamental business domains in logical order.

Domain modules and derived capabilities, in dependency order (Feed is a query owned by `posts/`, not a module):

- [x] **Users**: Profile management (`profile(handle)` read, `updateProfile` owner-only upsert).
- [x] **Posts**: Content publishing and retrieval.
- [x] **Follows**: User relationships and edge rules.
- [x] **Feed**: Chronological posts from followed users. The query lives in `posts/`, which owns the feed queries per the architecture. The read asks `follows/` for the viewer's followed author IDs (cross-module read via `index.ts`), then queries its own `posts` table; no new table or migration.
- [x] **Likes**: Like, unlike, and the count on a post.
- [x] **Comments**: Create, list, and delete comments on a post.

**Exit criteria:** Every domain operation is exposed through GraphQL with service-level tests, the SQL-backed invariants (uniqueness, cascades) are covered by integration tests. The temporary `_ping` query was removed when the first domain resolver (`users/`) landed.

---

### Phase 5: Notifications

**Goal:** Persist notifications for follow, like, and comment events, in the same transaction as the operation that caused them.

- [x] Implement notification records for **follow**, **like**, and **comment** events, written in the transaction opened by the triggering module.
- [x] Implement listing, mark-as-read, and the unread count.

**Exit criteria:** Actions generate notifications addressed to the recipient (never the actor); the triggering write and its notification land together or not at all (transaction rollback).

---

### Phase 6: Realtime layer

**Goal:** Push live updates to active clients.

- [x] Add Socket.IO (`@nestjs/websockets`, `@nestjs/platform-socket.io`) and wire the already-installed `ioredis` client (currently unused) for realtime fan-out.
- [x] Integrate Socket.IO gateway with handshake authentication.
- [x] Dispatch realtime events after the database transaction commits: new notifications and like-count updates.

**Exit criteria:** Authenticated clients receive post-commit events over WebSockets. Verified with e2e coverage for `notification.created` (follow/like/comment) and `post.likeCountUpdated` (like/unlike) delivered to the recipient's socket room after the transaction commits.

---

### Phase 7: Application packaging & final v1 audit

**Goal:** Prepare for deployment and verify scope completion.

- [x] Create multi-stage production Dockerfile and stack orchestration.
- [x] Run complete test suite and verify against project scope documents.
- [x] Final documentation audit — confirm status lines in [docs/README.md](README.md), [scope.md](requirements/scope.md), [architecture/overview.md](architecture/overview.md) match the shipped state (routine doc sync happens per change, per AGENTS.md).
- [x] Confirm Redis holds only realtime/ephemeral infrastructure, no domain data.
- [x] Optional: k6 load tests on performance-sensitive paths, on request.

**Exit criteria:** Full stack runs via Docker Compose and matches v1 specifications.
