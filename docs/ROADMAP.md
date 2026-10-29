# Roadmap — nivo

> **Status:** Target roadmap  
> **Last updated:** 2026-10-24  
> **Scope:** Reference [docs/requirements/scope.md](requirements/scope.md) and [docs/architecture/overview.md](architecture/overview.md).
> **Note:** This is a high-level guide. Follow [AGENTS.md](../AGENTS.md), [architecture/overview.md](architecture/overview.md) and [testing/plan.md](testing/plan.md) for detailed rules.

---

## Execution Plan

### Phase 1: Local infrastructure & database setup

**Goal:** Establish local development dependencies and configure data access layer.

- [x] Run Postgres and Redis via Docker Compose.
- [x] Configure ORM integration (Drizzle) and migration execution workflow.

**Exit criteria:** The application can run queries and execute migrations against the local infrastructure.

---

### Phase 2: Architecture base & static quality

**Goal:** Prepare application scaffolding and establish development guardrails.

- [ ] Implement central error handling and GraphQL integration.
- [ ] Establish standard domain module layout.
- [ ] Configure static analysis (`typecheck`) and base testing scripts.

**Exit criteria:** Core error mapping works, GraphQL endpoint responds, and quality scripts pass.

---

### Phase 3: Identity & authentication

**Goal:** Manage user identity and access control across API routes.

- [ ] Integrate authentication provider (Better Auth) with database persistence.
- [ ] Implement authentication guards and GraphQL context resolution.

**Exit criteria:** Users can authenticate, and protected resources validate active sessions.

---

### Phase 4: Core domain capabilities

**Goal:** Implement fundamental business domains in logical order.

- [ ] **Users**: Profile management.
- [ ] **Posts**: Content publishing and retrieval.
- [ ] **Follows**: User relationships and edge rules.
- [ ] **Likes & Comments**: Basic interactions on posts.

---

### Phase 5: Activity feed & notifications

**Goal:** Connect domain events to user feeds and transactional updates.

- [ ] Implement persistent notification system.
- [ ] Build follower-based chronological feed calculation.

**Exit criteria:** Actions generate target notifications and posts appear correctly in follower feeds.

---

### Phase 6: Realtime layer

**Goal:** Push live updates to active clients.

- [ ] Integrate Socket.IO gateway with authentication.
- [ ] Dispatch realtime events upon completed database transactions.

**Exit criteria:** Authenticated clients receive post-commit events over WebSockets.

---

### Phase 7: Application packaging & final v1 audit

**Goal:** Prepare for deployment and verify scope completion.

- [ ] Create multi-stage production Dockerfile and stack orchestration.
- [ ] Run complete test suite and verify against project scope documents.

**Exit criteria:** Full stack runs via Docker Compose and matches v1 specifications.
