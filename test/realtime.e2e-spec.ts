import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { io, type Socket } from 'socket.io-client';
import request from 'supertest';
import { createApp } from '../src/bootstrap.js';
import { truncateDatabase } from './setup/database.js';
import { getCookieHeader } from './setup/http.js';

describe('Realtime e2e', () => {
  let app: Awaited<ReturnType<typeof createApp>>;
  let url: string;

  beforeAll(async () => {
    app = await createApp();
    await app.init();
    await app.listen(0);
    const address = app.getHttpServer().address() as { port: number };
    url = `http://localhost:${address.port}`;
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

  function waitForEvent<T>(socket: Socket, event: string, timeoutMs = 5000): Promise<T> {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(
        () => reject(new Error(`Timed out waiting for ${event}`)),
        timeoutMs,
      );
      socket.once(event, (payload: T) => {
        clearTimeout(timer);
        resolve(payload);
      });
    });
  }

  async function connectSocket(cookie?: string): Promise<Socket> {
    return new Promise((resolve, reject) => {
      const socket = io(url, {
        transports: ['websocket'],
        ...(cookie ? { extraHeaders: { Cookie: cookie } } : {}),
      });

      socket.on('connect', () => resolve(socket));
      socket.on('connect_error', (err) => {
        reject(new Error(err.message));
      });

      setTimeout(() => {
        if (!socket.connected) {
          reject(new Error('connection timeout'));
        }
      }, 5000);
    });
  }

  it('rejects unauthenticated socket connections at handshake', async () => {
    const socket = io(url, {
      transports: ['websocket'],
      reconnection: false,
    });

    let connected = false;
    socket.on('connect', () => {
      connected = true;
    });

    const error = await new Promise<Error>((resolve, reject) => {
      const timer = setTimeout(() => {
        reject(new Error('Expected connect_error but timed out'));
      }, 5000);

      socket.once('connect_error', (err) => {
        clearTimeout(timer);
        resolve(err instanceof Error ? err : new Error(String(err)));
      });
    });

    socket.disconnect();

    expect(connected).toBe(false);
    expect(error.message).toBe('UNAUTHENTICATED');
  });

  it('accepts authenticated socket connections with session cookie', async () => {
    const { cookie } = await signUp('alice@example.com', 'Alice');

    const socket = await connectSocket(cookie);

    expect(socket.connected).toBe(true);
    socket.disconnect();
  });

  it('delivers notification.created to the recipient after a follow commits', async () => {
    const { cookie: aliceCookie, id: aliceId } = await signUp('alice@example.com', 'Alice');
    const { cookie: bobCookie } = await signUp('bob@example.com', 'Bob');

    const aliceSocket = await connectSocket(aliceCookie);

    const eventPromise = waitForEvent<{
      id: string;
      recipientId: string;
      actorId: string;
      type: string;
      postId: string | null;
    }>(aliceSocket, 'notification.created');

    await graphql(
      bobCookie,
      `mutation { follow(input: { followingId: "${aliceId}" }) { followerId followingId } }`,
    );

    const payload = await eventPromise;

    expect(payload.recipientId).toBe(aliceId);
    expect(payload.actorId).not.toBe(aliceId);
    expect(payload.type).toBe('follow');

    aliceSocket.disconnect();
  });

  it('delivers notification.created to the post author after a like commits', async () => {
    const { cookie: aliceCookie, id: aliceId } = await signUp('alice@example.com', 'Alice');
    const { cookie: bobCookie, id: bobId } = await signUp('bob@example.com', 'Bob');

    const aliceSocket = await connectSocket(aliceCookie);

    const postId = await createPost(aliceCookie, 'hello');

    const eventPromise = waitForEvent<{
      id: string;
      recipientId: string;
      actorId: string;
      type: string;
      postId: string | null;
    }>(aliceSocket, 'notification.created');

    await graphql(
      bobCookie,
      `mutation { like(input: { postId: "${postId}" }) { postId likeCount } }`,
    );

    const payload = await eventPromise;

    expect(payload.recipientId).toBe(aliceId);
    expect(payload.actorId).toBe(bobId);
    expect(payload.type).toBe('like');
    expect(payload.postId).toBe(postId);

    aliceSocket.disconnect();
  });

  it('delivers notification.created to the post author after a comment commits', async () => {
    const { cookie: aliceCookie, id: aliceId } = await signUp('alice@example.com', 'Alice');
    const { cookie: bobCookie, id: bobId } = await signUp('bob@example.com', 'Bob');

    const aliceSocket = await connectSocket(aliceCookie);

    const postId = await createPost(aliceCookie, 'hello');

    const eventPromise = waitForEvent<{
      id: string;
      recipientId: string;
      actorId: string;
      type: string;
      postId: string | null;
    }>(aliceSocket, 'notification.created');

    await graphql(
      bobCookie,
      `mutation { createComment(input: { postId: "${postId}", content: "nice post" }) { id } }`,
    );

    const payload = await eventPromise;

    expect(payload.recipientId).toBe(aliceId);
    expect(payload.actorId).toBe(bobId);
    expect(payload.type).toBe('comment');
    expect(payload.postId).toBe(postId);

    aliceSocket.disconnect();
  });

  it('delivers post.likeCountUpdated to connected clients after like and unlike commit', async () => {
    const { cookie: aliceCookie } = await signUp('alice@example.com', 'Alice');
    const { cookie: bobCookie } = await signUp('bob@example.com', 'Bob');

    const aliceSocket = await connectSocket(aliceCookie);
    const bobSocket = await connectSocket(bobCookie);

    const postId = await createPost(aliceCookie, 'hello');

    const likeEventPromise = waitForEvent<{ postId: string; likeCount: number }>(
      aliceSocket,
      'post.likeCountUpdated',
    );

    await graphql(
      bobCookie,
      `mutation { like(input: { postId: "${postId}" }) { postId likeCount } }`,
    );

    const likePayload = await likeEventPromise;
    expect(likePayload.postId).toBe(postId);
    expect(likePayload.likeCount).toBe(1);

    const unlikeEventPromise = waitForEvent<{ postId: string; likeCount: number }>(
      aliceSocket,
      'post.likeCountUpdated',
    );

    await graphql(
      bobCookie,
      `mutation { unlike(input: { postId: "${postId}" }) { postId likeCount } }`,
    );

    const unlikePayload = await unlikeEventPromise;
    expect(unlikePayload.postId).toBe(postId);
    expect(unlikePayload.likeCount).toBe(0);

    aliceSocket.disconnect();
    bobSocket.disconnect();
  });
});
