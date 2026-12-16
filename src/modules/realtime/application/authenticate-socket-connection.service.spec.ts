import { describe, expect, it, vi, beforeEach } from 'vitest';
import { AuthenticateSocketConnectionService } from './authenticate-socket-connection.service.js';
import { auth } from '#modules/auth/index.js';

const mockGetSession = vi.fn();

beforeEach(() => {
  vi.spyOn(auth.api, 'getSession').mockImplementation(mockGetSession);
  mockGetSession.mockReset();
});

describe('AuthenticateSocketConnectionService', () => {
  const service = new AuthenticateSocketConnectionService();

  it('returns mapped user when a valid session exists', async () => {
    mockGetSession.mockResolvedValue({
      response: {
        user: {
          id: 'user-1',
          email: 'ada@example.com',
          name: 'Ada',
          image: null,
          emailVerified: true,
        },
        session: {
          id: 'session-1',
          token: 'token-1',
          expiresAt: new Date(),
          userId: 'user-1',
        },
      },
      headers: new Headers(),
    } as any);

    const user = await service.authenticate({
      cookie: 'session_token=abc',
    });

    expect(user).toEqual({
      id: 'user-1',
      email: 'ada@example.com',
      name: 'Ada',
      image: null,
      emailVerified: true,
    });
    expect(mockGetSession).toHaveBeenCalledTimes(1);
  });

  it('returns null when no session exists', async () => {
    mockGetSession.mockResolvedValue({
      response: null,
      headers: new Headers(),
    } as any);

    const user = await service.authenticate({});

    expect(user).toBeNull();
  });

  it('throws UnauthenticatedError from requireAuthenticated when no session', async () => {
    mockGetSession.mockResolvedValue({
      response: null,
      headers: new Headers(),
    } as any);

    await expect(service.requireAuthenticated({})).rejects.toThrow('Authentication required');
  });
});
