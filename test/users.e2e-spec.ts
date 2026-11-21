import request from 'supertest';
import { createApp } from '../src/bootstrap.js';
import { truncateDatabase } from './setup/database.js';
import { getCookieHeader } from './setup/http.js';

describe('Users e2e', () => {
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

  it('creates, reads publicly, and conflicts on a taken handle', async () => {
    const signUp = await request(app.getHttpServer())
      .post('/api/auth/sign-up/email')
      .send({ name: 'Ada', email: 'ada@example.com', password: 'password123' })
      .expect(200);
    const cookie = getCookieHeader(signUp.headers['set-cookie']);
    expect(cookie).not.toBe('');

    const updated = await request(app.getHttpServer())
      .post('/graphql')
      .set('Cookie', cookie)
      .send({
        query:
          'mutation { updateProfile(input: { displayName: "Ada Lovelace", handle: "ada", bio: "hi" }) { handle displayName bio } }',
      })
      .expect(200);

    expect(updated.body.data.updateProfile.handle).toBe('ada');
    expect(updated.body.data.updateProfile.displayName).toBe('Ada Lovelace');

    const publicRead = await request(app.getHttpServer())
      .post('/graphql')
      .send({ query: '{ profile(handle: "ada") { handle displayName bio } }' })
      .expect(200);

    expect(publicRead.body.data.profile.handle).toBe('ada');
    expect(publicRead.body.data.profile.bio).toBe('hi');

    const second = await request(app.getHttpServer())
      .post('/api/auth/sign-up/email')
      .send({ name: 'Bob', email: 'bob@example.com', password: 'password123' })
      .expect(200);
    const secondCookie = getCookieHeader(second.headers['set-cookie']);

    const conflict = await request(app.getHttpServer())
      .post('/graphql')
      .set('Cookie', secondCookie)
      .send({
        query:
          'mutation { updateProfile(input: { displayName: "Bob", handle: "ada" }) { handle } }',
      })
      .expect(200);

    expect(conflict.body.errors?.[0]?.extensions?.code).toBe('CONFLICT');

    const unauthenticated = await request(app.getHttpServer())
      .post('/graphql')
      .send({
        query: 'mutation { updateProfile(input: { displayName: "X", handle: "x" }) { handle } }',
      })
      .expect(200);

    expect(unauthenticated.body.errors?.[0]?.extensions?.code).toBe('UNAUTHENTICATED');
  });
});
