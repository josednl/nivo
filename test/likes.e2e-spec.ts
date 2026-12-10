import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/bootstrap.js';
import { truncateDatabase } from './setup/database.js';
import { getCookieHeader } from './setup/http.js';

describe('likes e2e', () => {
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

  it('likes a post, returns the count, unlikes, and is idempotent', async () => {
    const { cookie: aliceCookie } = await signUp('alice@example.com', 'Alice');

    const postId = await createPost(aliceCookie, 'hello');

    const likeResponse = await graphql(
      aliceCookie,
      `mutation { like(input: { postId: "${postId}" }) { postId likeCount } }`,
    );
    expect(likeResponse.body.errors).toBeUndefined();
    expect(likeResponse.body.data.like).toEqual({ postId, likeCount: 1 });

    const countResponse = await graphql(
      undefined,
      `query { post(id: "${postId}") { id likeCount } }`,
    );
    expect(countResponse.body.errors).toBeUndefined();
    expect(countResponse.body.data.post.likeCount).toBe(1);

    const secondLike = await graphql(
      aliceCookie,
      `mutation { like(input: { postId: "${postId}" }) { postId likeCount } }`,
    );
    expect(secondLike.body.errors).toBeUndefined();
    expect(secondLike.body.data.like.likeCount).toBe(1);

    const unlikeResponse = await graphql(
      aliceCookie,
      `mutation { unlike(input: { postId: "${postId}" }) { postId likeCount } }`,
    );
    expect(unlikeResponse.body.errors).toBeUndefined();
    expect(unlikeResponse.body.data.unlike).toEqual({ postId, likeCount: 0 });

    const again = await graphql(
      aliceCookie,
      `mutation { unlike(input: { postId: "${postId}" }) { postId likeCount } }`,
    );
    expect(again.body.errors).toBeUndefined();
    expect(again.body.data.unlike.likeCount).toBe(0);
  });

  it('allows liking your own post', async () => {
    const { cookie: aliceCookie } = await signUp('alice@example.com', 'Alice');
    const postId = await createPost(aliceCookie, 'hello');

    const response = await graphql(
      aliceCookie,
      `mutation { like(input: { postId: "${postId}" }) { postId likeCount } }`,
    );
    expect(response.body.errors).toBeUndefined();
    expect(response.body.data.like.likeCount).toBe(1);
  });

  it('liking a nonexistent post returns NOT_FOUND', async () => {
    const { cookie: aliceCookie } = await signUp('alice@example.com', 'Alice');

    const response = await graphql(
      aliceCookie,
      'mutation { like(input: { postId: "missing" }) { postId likeCount } }',
    );
    expect(response.body.errors?.[0]?.extensions?.code).toBe('NOT_FOUND');
    expect(response.body.data).toBeNull();
  });

  it('requires authentication to like and unlike', async () => {
    const likeResponse = await graphql(
      undefined,
      'mutation { like(input: { postId: "p1" }) { postId likeCount } }',
    );
    expect(likeResponse.body.errors?.[0]?.extensions?.code).toBe('UNAUTHENTICATED');

    const unlikeResponse = await graphql(
      undefined,
      'mutation { unlike(input: { postId: "p1" }) { postId likeCount } }',
    );
    expect(unlikeResponse.body.errors?.[0]?.extensions?.code).toBe('UNAUTHENTICATED');
  });
});
