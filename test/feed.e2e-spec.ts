import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/bootstrap.js';
import { truncateDatabase } from './setup/database.js';
import { getCookieHeader } from './setup/http.js';

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

describe('feed e2e', () => {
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

  it('shows posts from followed users only, newest first', async () => {
    const { cookie: aliceCookie } = await signUp('alice@example.com', 'Alice');
    const { cookie: bobCookie, id: bobId } = await signUp('bob@example.com', 'Bob');
    const { cookie: carolCookie, id: carolId } = await signUp('carol@example.com', 'Carol');

    await graphql(
      aliceCookie,
      `mutation { follow(input: { followingId: "${bobId}" }) { followerId followingId } }`,
    );
    await graphql(
      aliceCookie,
      `mutation { follow(input: { followingId: "${carolId}" }) { followerId followingId } }`,
    );

    const bobPost = await graphql(
      bobCookie,
      'mutation { createPost(input: { content: "from bob" }) { id content createdAt } }',
    );
    await sleep(10);
    const carolPost = await graphql(
      carolCookie,
      'mutation { createPost(input: { content: "from carol" }) { id content createdAt } }',
    );

    await graphql(aliceCookie, 'mutation { createPost(input: { content: "self post" }) { id } }');

    const feed = await graphql(aliceCookie, 'query { feed { id content } }');

    expect(feed.body.errors).toBeUndefined();
    expect(feed.body.data.feed).toHaveLength(2);
    expect(feed.body.data.feed.map((post: { id: string }) => post.id)).toEqual([
      carolPost.body.data.createPost.id,
      bobPost.body.data.createPost.id,
    ]);
  });

  it('returns empty feed when viewer follows nobody', async () => {
    const { cookie: aliceCookie } = await signUp('alice@example.com', 'Alice');
    const { id: bobId } = await signUp('bob@example.com', 'Bob');

    await graphql(
      aliceCookie,
      `mutation { follow(input: { followingId: "${bobId}" }) { followerId followingId } }`,
    );
    await graphql(
      aliceCookie,
      `mutation { unfollow(input: { followingId: "${bobId}" }) { followerId followingId } }`,
    );

    const feed = await graphql(aliceCookie, 'query { feed { id } }');

    expect(feed.body.errors).toBeUndefined();
    expect(feed.body.data.feed).toHaveLength(0);
  });

  it('requires authentication', async () => {
    const response = await graphql(undefined, 'query { feed { id } }');

    expect(response.body.errors?.[0]?.extensions?.code).toBe('UNAUTHENTICATED');
  });
});
