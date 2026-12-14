import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/bootstrap.js';
import { truncateDatabase } from './setup/database.js';
import { getCookieHeader } from './setup/http.js';

describe('notifications e2e', () => {
  let app: Awaited<ReturnType<typeof createApp>>;

  beforeAll(async () => {
    app = await createApp();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(async () => {
    await truncateDatabase();
  });

  async function signUp(email: string, name: string) {
    const response = await request(app.getHttpServer())
      .post('/api/auth/sign-up/email')
      .send({ email, password: 'password123', name })
      .expect(200);
    const cookie = getCookieHeader(response.headers['set-cookie'] as string | string[]);
    expect(cookie).toBeTruthy();
    const id = (response.body as { user?: { id?: string } }).user?.id;
    expect(id).toBeTruthy();
    return { cookie, id: id as string };
  }

  async function graphql(cookie: string | undefined, query: string) {
    const req = request(app.getHttpServer()).post('/graphql').send({ query });
    if (cookie) {
      req.set('Cookie', cookie);
    }
    return req;
  }

  async function createPost(cookie: string, content: string) {
    const response = await graphql(
      cookie,
      `mutation { createPost(input: { content: "${content}" }) { id } }`,
    );
    expect(response.body.errors).toBeUndefined();
    return response.body.data.createPost.id as string;
  }

  it('requires authentication for notifications queries and mutations', async () => {
    const listResponse = await graphql(
      undefined,
      `
        query {
          notifications {
            id
          }
        }
      `,
    );
    expect(listResponse.body.errors?.[0]?.extensions?.code).toBe('UNAUTHENTICATED');

    const countResponse = await graphql(
      undefined,
      `
        query {
          unreadNotificationCount
        }
      `,
    );
    expect(countResponse.body.errors?.[0]?.extensions?.code).toBe('UNAUTHENTICATED');

    const markResponse = await graphql(
      undefined,
      `
        mutation {
          markNotificationRead(id: "n1") {
            id
          }
        }
      `,
    );
    expect(markResponse.body.errors?.[0]?.extensions?.code).toBe('UNAUTHENTICATED');

    const markAllResponse = await graphql(
      undefined,
      `
        mutation {
          markAllNotificationsRead
        }
      `,
    );
    expect(markAllResponse.body.errors?.[0]?.extensions?.code).toBe('UNAUTHENTICATED');
  });

  it('generates notifications for follows, likes, and comments, then marks them read', async () => {
    const { cookie: aliceCookie, id: aliceId } = await signUp('alice@example.com', 'Alice');
    const { cookie: bobCookie, id: bobId } = await signUp('bob@example.com', 'Bob');

    const postId = await createPost(aliceCookie, 'hello');

    // bob follows alice -> notification to alice
    await graphql(
      bobCookie,
      `mutation { follow(input: { followingId: "${aliceId}" }) { followerId followingId } }`,
    );
    // bob likes alice's post -> notification to alice
    await graphql(
      bobCookie,
      `mutation { like(input: { postId: "${postId}" }) { postId likeCount } }`,
    );
    // bob comments on alice's post -> notification to alice
    await graphql(
      bobCookie,
      `mutation { createComment(input: { postId: "${postId}", content: "nice" }) { id } }`,
    );

    const listResponse = await graphql(
      aliceCookie,
      `
        query {
          notifications {
            id
            type
            actorId
            postId
            readAt
            createdAt
          }
        }
      `,
    );
    expect(listResponse.body.errors).toBeUndefined();
    const notifications = listResponse.body.data.notifications as Array<{
      id: string;
      type: string;
      actorId: string;
      postId: string | null;
      readAt: string | null;
    }>;
    expect(notifications.length).toBeGreaterThanOrEqual(3);
    expect(notifications.every((n) => n.actorId === bobId)).toBe(true);
    expect(notifications.every((n) => n.readAt === null)).toBe(true);

    const countResponse = await graphql(
      aliceCookie,
      `
        query {
          unreadNotificationCount
        }
      `,
    );
    expect(countResponse.body.errors).toBeUndefined();
    const unreadCount = countResponse.body.data.unreadNotificationCount as number;
    expect(unreadCount).toBeGreaterThanOrEqual(3);

    // mark one notification as read
    const notificationId = notifications[0].id;
    const markResponse = await graphql(
      aliceCookie,
      `mutation { markNotificationRead(id: "${notificationId}") { id readAt } }`,
    );
    expect(markResponse.body.errors).toBeUndefined();
    expect(markResponse.body.data.markNotificationRead.id).toBe(notificationId);
    expect(markResponse.body.data.markNotificationRead.readAt).toBeTruthy();

    // idempotent re-mark
    const againResponse = await graphql(
      aliceCookie,
      `mutation { markNotificationRead(id: "${notificationId}") { id readAt } }`,
    );
    expect(againResponse.body.errors).toBeUndefined();

    const countAfterMark = await graphql(
      aliceCookie,
      `
        query {
          unreadNotificationCount
        }
      `,
    );
    expect(countAfterMark.body.data.unreadNotificationCount).toBe(unreadCount - 1);

    // bob cannot mark alice's notification
    const foreignResponse = await graphql(
      bobCookie,
      `mutation { markNotificationRead(id: "${notificationId}") { id } }`,
    );
    expect(foreignResponse.body.errors?.[0]?.extensions?.code).toBe('NOT_FOUND');

    // mark all remaining read
    const markAllResponse = await graphql(
      aliceCookie,
      `
        mutation {
          markAllNotificationsRead
        }
      `,
    );
    expect(markAllResponse.body.errors).toBeUndefined();
    const countAfterAll = await graphql(
      aliceCookie,
      `
        query {
          unreadNotificationCount
        }
      `,
    );
    expect(countAfterAll.body.data.unreadNotificationCount).toBe(0);
  });
});
