import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/bootstrap.js';
import { truncateDatabase } from './setup/database.js';
import { getCookieHeader } from './setup/http.js';

describe('posts e2e', () => {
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
    return cookie;
  }

  it('publishes, reads, updates, and deletes a post', async () => {
    const ownerCookie = await signUp('owner@example.com', 'Owner');
    const otherCookie = await signUp('other@example.com', 'Other');

    const createResponse = await request(app.getHttpServer())
      .post('/graphql')
      .set('Cookie', ownerCookie)
      .send({
        query: 'mutation { createPost(input: { content: "hello" }) { id content authorId } }',
      });

    expect(createResponse.body.errors).toBeUndefined();
    const postId = createResponse.body.data.createPost.id;
    expect(createResponse.body.data.createPost.content).toBe('hello');

    const readResponse = await request(app.getHttpServer())
      .post('/graphql')
      .send({ query: `query { post(id: "${postId}") { id content } }` });

    expect(readResponse.body.errors).toBeUndefined();
    expect(readResponse.body.data.post.content).toBe('hello');

    const updateResponse = await request(app.getHttpServer())
      .post('/graphql')
      .set('Cookie', ownerCookie)
      .send({
        query: `mutation { updatePost(id: "${postId}", input: { content: "updated" }) { id content } }`,
      });

    expect(updateResponse.body.errors).toBeUndefined();
    expect(updateResponse.body.data.updatePost.content).toBe('updated');

    const forbiddenResponse = await request(app.getHttpServer())
      .post('/graphql')
      .set('Cookie', otherCookie)
      .send({
        query: `mutation { updatePost(id: "${postId}", input: { content: "hacked" }) { id content } }`,
      });

    expect(forbiddenResponse.body.errors?.[0]?.extensions?.code).toBe('FORBIDDEN');

    const deleteResponse = await request(app.getHttpServer())
      .post('/graphql')
      .set('Cookie', ownerCookie)
      .send({ query: `mutation { deletePost(id: "${postId}") { id } }` });

    expect(deleteResponse.body.errors).toBeUndefined();
    expect(deleteResponse.body.data.deletePost.id).toBe(postId);

    const missingResponse = await request(app.getHttpServer())
      .post('/graphql')
      .send({ query: `query { post(id: "${postId}") { id } }` });

    expect(missingResponse.body.errors?.[0]?.extensions?.code).toBe('NOT_FOUND');
  });

  it('requires authentication to publish', async () => {
    const response = await request(app.getHttpServer())
      .post('/graphql')
      .send({ query: 'mutation { createPost(input: { content: "hello" }) { id } }' });

    expect(response.body.errors?.[0]?.extensions?.code).toBe('UNAUTHENTICATED');
  });

  it('requires authentication to update', async () => {
    const response = await request(app.getHttpServer())
      .post('/graphql')
      .send({ query: 'mutation { updatePost(id: "missing", input: { content: "x" }) { id } }' });

    expect(response.body.errors?.[0]?.extensions?.code).toBe('UNAUTHENTICATED');
  });

  it('requires authentication to delete', async () => {
    const response = await request(app.getHttpServer())
      .post('/graphql')
      .send({ query: 'mutation { deletePost(id: "missing") { id } }' });

    expect(response.body.errors?.[0]?.extensions?.code).toBe('UNAUTHENTICATED');
  });
});
