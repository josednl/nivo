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
    return cookie;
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
    const cookie = await signUp('alice@example.com', 'Alice');

    const socket = await connectSocket(cookie);

    expect(socket.connected).toBe(true);
    socket.disconnect();
  });
});
