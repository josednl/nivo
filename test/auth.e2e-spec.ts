import request from 'supertest';
import { createApp } from '../src/bootstrap.js';
import { truncateAuthTables } from './setup/database.js';

function getCookieHeader(setCookie: string | string[] | undefined): string {
  const cookies = Array.isArray(setCookie) ? setCookie : setCookie ? [setCookie] : [];

  return cookies.map((cookie) => cookie.split(';')[0]).join('; ');
}

describe('Auth e2e', () => {
  let app: Awaited<ReturnType<typeof createApp>>;

  beforeAll(async () => {
    app = await createApp();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(async () => {
    await truncateAuthTables();
  });

  it('registers, logs in, resolves and invalidates a session', async () => {
    const email = 'ada@example.com';
    const password = 'password123';

    const signUp = await request(app.getHttpServer())
      .post('/api/auth/sign-up/email')
      .send({ name: 'Ada', email, password })
      .expect(200);

    expect(signUp.body.user.email).toBe(email);
    expect(getCookieHeader(signUp.headers['set-cookie'])).not.toBe('');

    const signIn = await request(app.getHttpServer())
      .post('/api/auth/sign-in/email')
      .send({ email, password })
      .expect(200);

    expect(signIn.body.user.email).toBe(email);

    const sessionCookie = getCookieHeader(signIn.headers['set-cookie']);
    expect(sessionCookie).not.toBe('');

    const session = await request(app.getHttpServer())
      .get('/api/auth/get-session')
      .set('Cookie', sessionCookie)
      .expect(200);

    expect(session.body.user.email).toBe(email);

    await request(app.getHttpServer())
      .post('/api/auth/sign-out')
      .set('Cookie', sessionCookie)
      .expect(200);

    const signedOut = await request(app.getHttpServer())
      .get('/api/auth/get-session')
      .set('Cookie', sessionCookie)
      .expect(200);

    expect(signedOut.body).toBeNull();
  });

  it('rejects the protected me query without a session', async () => {
    const response = await request(app.getHttpServer())
      .post('/graphql')
      .send({ query: '{ me { id email } }' })
      .expect(200);

    expect(response.body.errors?.[0]?.extensions?.code).toBe('UNAUTHENTICATED');
  });

  it('resolves the viewer for the protected me query', async () => {
    const email = 'ada@example.com';
    const password = 'password123';

    const signUp = await request(app.getHttpServer())
      .post('/api/auth/sign-up/email')
      .send({ name: 'Ada', email, password })
      .expect(200);

    const sessionCookie = getCookieHeader(signUp.headers['set-cookie']);
    expect(sessionCookie).not.toBe('');

    const response = await request(app.getHttpServer())
      .post('/graphql')
      .set('Cookie', sessionCookie)
      .send({ query: '{ me { id email name } }' })
      .expect(200);

    expect(response.body.data.me.email).toBe(email);
    expect(response.body.data.me.name).toBe('Ada');
  });

  it('keeps GraphQL and the health check working', async () => {
    const graphql = await request(app.getHttpServer())
      .post('/graphql')
      .send({ query: '{ _ping }' })
      .expect(200);

    expect(graphql.body.data._ping).toBe(true);

    const health = await request(app.getHttpServer()).get('/').expect(200);

    expect(health.body.status).toBe('ok');
  });
});
