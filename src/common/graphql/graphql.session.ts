import { auth } from '#modules/auth/index.js';
import { toHeaders } from './graphql.headers.js';
import type { AuthSession, AuthUser } from './graphql-context.js';

export interface ResolvedSession {
  user: AuthUser | null;
  session: AuthSession | null;
  responseHeaders: Headers | null;
}

export async function resolveSessionFromHeaders(
  headers: Record<string, string | string[] | undefined>,
): Promise<ResolvedSession> {
  const result = await auth.api.getSession({
    headers: toHeaders(headers),
    returnHeaders: true,
  });

  const data = result?.response ?? null;

  const user: AuthUser | null = data?.user
    ? {
        id: data.user.id,
        email: data.user.email,
        name: data.user.name,
        image: data.user.image ?? null,
        emailVerified: Boolean(data.user.emailVerified),
      }
    : null;

  const session: AuthSession | null = data?.session
    ? {
        id: data.session.id,
        token: data.session.token,
        expiresAt:
          data.session.expiresAt instanceof Date
            ? data.session.expiresAt
            : new Date(data.session.expiresAt),
        userId: data.session.userId,
      }
    : null;

  return { user, session, responseHeaders: result?.headers ?? null };
}
