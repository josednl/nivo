import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/bootstrap.js';
import { truncateDatabase } from './setup/database.js';
import { getCookieHeader } from './setup/http.js';

describe('follows e2e', () => {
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

  it('follows a user and lists followers and following publicly', async () => {
    const { cookie: aliceCookie, id: aliceId } = await signUp('alice@example.com', 'Alice');
    const { id: bobId } = await signUp('bob@example.com', 'Bob');

    const followResponse = await graphql(
      aliceCookie,
      `mutation { follow(input: { followingId: "${bobId}" }) { followerId followingId createdAt } }`,
    );

    expect(followResponse.body.errors).toBeUndefined();
    expect(followResponse.body.data.follow.followerId).toBe(aliceId);
    expect(followResponse.body.data.follow.followingId).toBe(bobId);
    expect(followResponse.body.data.follow.createdAt).toBeTruthy();

    const followersResponse = await graphql(
      undefined,
      `query { followers(userId: "${bobId}") { followerId followingId } }`,
    );

    expect(followersResponse.body.errors).toBeUndefined();
    expect(followersResponse.body.data.followers).toHaveLength(1);
    expect(followersResponse.body.data.followers[0].followerId).toBe(aliceId);

    const followingResponse = await graphql(
      undefined,
      `query { following(userId: "${aliceId}") { followerId followingId } }`,
    );

    expect(followingResponse.body.errors).toBeUndefined();
    expect(followingResponse.body.data.following).toHaveLength(1);
    expect(followingResponse.body.data.following[0].followingId).toBe(bobId);
  });

  it('follow is idempotent: a second follow returns the same edge', async () => {
    const { cookie: aliceCookie, id: aliceId } = await signUp('alice@example.com', 'Alice');
    const { id: bobId } = await signUp('bob@example.com', 'Bob');

    const first = await graphql(
      aliceCookie,
      `mutation { follow(input: { followingId: "${bobId}" }) { followerId followingId } }`,
    );
    const second = await graphql(
      aliceCookie,
      `mutation { follow(input: { followingId: "${bobId}" }) { followerId followingId } }`,
    );

    expect(first.body.errors).toBeUndefined();
    expect(second.body.errors).toBeUndefined();
    expect(second.body.data.follow).toEqual(first.body.data.follow);

    const followingResponse = await graphql(
      undefined,
      `query { following(userId: "${aliceId}") { followerId followingId } }`,
    );

    expect(followingResponse.body.data.following).toHaveLength(1);
  });

  it('self-follow returns VALIDATION_FAILED', async () => {
    const { cookie: aliceCookie, id: aliceId } = await signUp('alice@example.com', 'Alice');

    const response = await graphql(
      aliceCookie,
      `mutation { follow(input: { followingId: "${aliceId}" }) { followerId followingId } }`,
    );

    expect(response.body.errors?.[0]?.extensions?.code).toBe('VALIDATION_FAILED');
    expect(response.body.data).toBeNull();
  });

  it('unfollow removes the edge and is idempotent when absent', async () => {
    const { cookie: aliceCookie, id: aliceId } = await signUp('alice@example.com', 'Alice');
    const { id: bobId } = await signUp('bob@example.com', 'Bob');

    await graphql(
      aliceCookie,
      `mutation { follow(input: { followingId: "${bobId}" }) { followerId followingId } }`,
    );

    const unfollowResponse = await graphql(
      aliceCookie,
      `mutation { unfollow(input: { followingId: "${bobId}" }) { followerId followingId } }`,
    );

    expect(unfollowResponse.body.errors).toBeUndefined();
    expect(unfollowResponse.body.data.unfollow).toEqual({
      followerId: aliceId,
      followingId: bobId,
    });

    const followingResponse = await graphql(
      undefined,
      `query { following(userId: "${aliceId}") { followerId followingId } }`,
    );

    expect(followingResponse.body.data.following).toHaveLength(0);

    const again = await graphql(
      aliceCookie,
      `mutation { unfollow(input: { followingId: "${bobId}" }) { followerId followingId } }`,
    );

    expect(again.body.errors).toBeUndefined();
    expect(again.body.data.unfollow).toEqual({
      followerId: aliceId,
      followingId: bobId,
    });
  });

  it('requires authentication to follow', async () => {
    const response = await graphql(
      undefined,
      'mutation { follow(input: { followingId: "some-id" }) { followerId followingId } }',
    );

    expect(response.body.errors?.[0]?.extensions?.code).toBe('UNAUTHENTICATED');
  });
});
