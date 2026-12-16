import { Injectable } from '@nestjs/common';
import { UnauthenticatedError } from '#common/errors/index.js';
import { resolveSessionFromHeaders } from '#common/graphql/index.js';
import type { AuthUser } from '#common/graphql/index.js';

@Injectable()
export class AuthenticateSocketConnectionService {
  async authenticate(
    headers: Record<string, string | string[] | undefined>,
  ): Promise<AuthUser | null> {
    const { user } = await resolveSessionFromHeaders(headers);
    return user;
  }

  async requireAuthenticated(
    headers: Record<string, string | string[] | undefined>,
  ): Promise<AuthUser> {
    const user = await this.authenticate(headers);
    if (!user) {
      throw new UnauthenticatedError();
    }
    return user;
  }
}
