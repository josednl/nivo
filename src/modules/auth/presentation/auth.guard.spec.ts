import { ExecutionContext } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { AuthGuard } from './auth.guard.js';
import { UnauthenticatedError } from '#common/errors/index.js';

function makeContext(user: unknown): ExecutionContext {
  return {
    getType: () => 'graphql',
    getArgs: () => [null, {}, { user }, null],
    getContext: () => ({ user }),
    getHandler: () => ({}),
    getClass: () => ({}),
  } as unknown as ExecutionContext;
}

describe('AuthGuard', () => {
  const guard = new AuthGuard();

  it('allows authenticated requests', () => {
    const ctx = makeContext({ id: 'user-1' });
    expect(guard.canActivate(ctx)).toBe(true);
  });

  it('throws UnauthenticatedError for anonymous requests', () => {
    const ctx = makeContext(null);
    expect(() => guard.canActivate(ctx)).toThrow(UnauthenticatedError);
  });
});
