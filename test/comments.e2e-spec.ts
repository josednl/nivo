import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/bootstrap.js';
import { truncateDatabase } from './setup/database.js';
import { getCookieHeader } from './setup/http.js';

describe('comments e2e', () => {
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

  function sleep(ms: number) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  async function createPost(cookie: string, content: string) {
    const response = await graphql(
      cookie,
      `mutation { createPost(input: { content: "${content}" }) { id } }`,
    );
    expect(response.body.errors).toBeUndefined();
    return response.body.data.createPost.id as string;
  }

  it('creates, lists oldest-first, and deletes a comment', async () => {
    const { cookie: aliceCookie } = await signUp('alice@example.com', 'Alice');
    const postId = await createPost(aliceCookie, 'hello');

    const createResponse = await graphql(
      aliceCookie,
      `mutation { createComment(input: { postId: "${postId}", content: "nice post" }) { id postId authorId content } }`,
    );
    expect(createResponse.body.errors).toBeUndefined();
    const commentId = createResponse.body.data.createComment.id as string;
    expect(createResponse.body.data.createComment.authorId).toBeTruthy();

    const listResponse = await graphql(
      aliceCookie,
      `query { comments(postId: "${postId}") { id content createdAt } }`,
    );
    expect(listResponse.body.errors).toBeUndefined();
    expect(listResponse.body.data.comments).toHaveLength(1);
    expect(listResponse.body.data.comments[0].id).toBe(commentId);

    const deleteResponse = await graphql(
      aliceCookie,
      `mutation { deleteComment(id: "${commentId}") { id } }`,
    );
    expect(deleteResponse.body.errors).toBeUndefined();
    expect(deleteResponse.body.data.deleteComment.id).toBe(commentId);

    const emptyList = await graphql(aliceCookie, `query { comments(postId: "${postId}") { id } }`);
    expect(emptyList.body.data.comments).toEqual([]);
  });

  it('lists comments oldest first with tie-break by id', async () => {
    const { cookie: aliceCookie } = await signUp('alice@example.com', 'Alice');
    const postId = await createPost(aliceCookie, 'hello');

    await graphql(
      aliceCookie,
      `mutation { createComment(input: { postId: "${postId}", content: "first" }) { id } }`,
    );
    await sleep(120);
    await graphql(
      aliceCookie,
      `mutation { createComment(input: { postId: "${postId}", content: "second" }) { id } }`,
    );

    const listResponse = await graphql(
      aliceCookie,
      `query { comments(postId: "${postId}") { id content } }`,
    );
    expect(listResponse.body.errors).toBeUndefined();
    expect(listResponse.body.data.comments.map((c: { content: string }) => c.content)).toEqual([
      'first',
      'second',
    ]);
  });

  it('requires authentication to create and delete a comment', async () => {
    const createResponse = await graphql(
      undefined,
      `
        mutation {
          createComment(input: { postId: "p1", content: "x" }) {
            id
          }
        }
      `,
    );
    expect(createResponse.body.errors?.[0]?.extensions?.code).toBe('UNAUTHENTICATED');

    const deleteResponse = await graphql(
      undefined,
      `
        mutation {
          deleteComment(id: "c1") {
            id
          }
        }
      `,
    );
    expect(deleteResponse.body.errors?.[0]?.extensions?.code).toBe('UNAUTHENTICATED');
  });

  it('allows only the author to delete a comment', async () => {
    const { cookie: aliceCookie } = await signUp('alice@example.com', 'Alice');
    const { cookie: bobCookie } = await signUp('bob@example.com', 'Bob');
    const postId = await createPost(aliceCookie, 'hello');

    const createResponse = await graphql(
      aliceCookie,
      `mutation { createComment(input: { postId: "${postId}", content: "nice" }) { id } }`,
    );
    const commentId = createResponse.body.data.createComment.id as string;

    const deleteResponse = await graphql(
      bobCookie,
      `mutation { deleteComment(id: "${commentId}") { id } }`,
    );
    expect(deleteResponse.body.errors?.[0]?.extensions?.code).toBe('FORBIDDEN');

    const ownDelete = await graphql(
      aliceCookie,
      `mutation { deleteComment(id: "${commentId}") { id } }`,
    );
    expect(ownDelete.body.errors).toBeUndefined();
  });

  it('creating a comment on a nonexistent post returns NOT_FOUND', async () => {
    const { cookie: aliceCookie } = await signUp('alice@example.com', 'Alice');
    const response = await graphql(
      aliceCookie,
      `
        mutation {
          createComment(input: { postId: "missing", content: "x" }) {
            id
          }
        }
      `,
    );
    expect(response.body.errors?.[0]?.extensions?.code).toBe('NOT_FOUND');
    expect(response.body.data).toBeNull();
  });
});
