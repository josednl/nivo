import { Logger } from '@nestjs/common';
import { GraphQLError, type GraphQLFormattedError } from 'graphql';
import { z } from 'zod';
import { ConflictError } from './conflict.error.js';
import { ForbiddenError } from './forbidden.error.js';
import { formatError } from './format-error.js';
import { NotFoundError } from './not-found.error.js';
import { UnauthenticatedError } from './unauthenticated.error.js';

const formattedError: GraphQLFormattedError = {
  message: 'Internal server error',
  extensions: {
    code: 'INTERNAL_SERVER_ERROR',
    stacktrace: ['sensitive stack trace'],
  },
};

function wrap(error: Error): GraphQLError {
  return new GraphQLError('resolver failed', {
    path: ['field'],
    originalError: error,
  });
}

describe('formatError', () => {
  beforeEach(() => {
    vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it.each([
    [new NotFoundError(), 'NOT_FOUND'],
    [new ForbiddenError(), 'FORBIDDEN'],
    [new ConflictError(), 'CONFLICT'],
    [new UnauthenticatedError(), 'UNAUTHENTICATED'],
  ])('maps %s to %s', (error, code) => {
    const result = formatError(formattedError, wrap(error));

    expect(result.extensions?.code).toBe(code);
  });

  it('keeps domain error details', () => {
    const result = formatError(
      formattedError,
      wrap(new NotFoundError('Missing post', { id: 'post-1' })),
    );

    expect(result.extensions).toEqual({
      code: 'NOT_FOUND',
      details: { id: 'post-1' },
    });
  });

  it('maps a ZodError to VALIDATION_FAILED with field issues', () => {
    const result = z.object({ id: z.string() }).safeParse({});
    if (result.success) {
      throw new Error('Expected validation to fail');
    }

    const formatted = formatError(formattedError, wrap(result.error));

    expect(formatted.extensions?.code).toBe('VALIDATION_FAILED');
    expect(formatted.extensions?.details).toEqual({
      issues: [{ path: 'id', message: expect.any(String) }],
    });
  });

  it('maps a database unique violation to CONFLICT without leaking the query', () => {
    const cause = Object.assign(new Error('duplicate key value violates unique constraint'), {
      name: 'PostgresError',
      code: '23505',
    });
    const queryError = Object.assign(new Error('Failed query: INSERT INTO "user_profiles"'), {
      cause,
    });

    const result = formatError(formattedError, wrap(queryError));

    expect(result.extensions?.code).toBe('CONFLICT');
    expect(result.message).not.toContain('INSERT');
  });

  it('maps a database check violation to VALIDATION_FAILED', () => {
    const cause = Object.assign(new Error('violates check constraint'), {
      name: 'PostgresError',
      code: '23514',
    });
    const queryError = Object.assign(new Error('Failed query: INSERT INTO "follows"'), {
      cause,
    });

    const result = formatError(formattedError, wrap(queryError));

    expect(result.extensions?.code).toBe('VALIDATION_FAILED');
    expect(result.message).not.toContain('INSERT');
  });

  it('finds a unique violation behind nested causes', () => {
    const cause = Object.assign(new Error('duplicate key'), {
      name: 'PostgresError',
      code: '23505',
    });
    const nested = Object.assign(new Error('driver error'), { cause });
    const outer = Object.assign(new Error('query failed'), { cause: nested });

    const result = formatError(formattedError, wrap(outer));

    expect(result.extensions?.code).toBe('CONFLICT');
  });

  it('masks unknown errors and removes the stack trace', () => {
    const result = formatError(formattedError, wrap(new Error('database password leaked')));

    expect(result.extensions).toEqual({ code: 'INTERNAL_ERROR' });
    expect(result.message).not.toContain('database password');
  });

  it('preserves GraphQL request errors', () => {
    const requestError: GraphQLFormattedError = {
      message: 'Cannot query field "missing" on type "Query".',
      extensions: { code: 'GRAPHQL_VALIDATION_FAILED' },
    };

    const result = formatError(
      requestError,
      new GraphQLError('Cannot query field "missing" on type "Query".', {
        extensions: { code: 'GRAPHQL_VALIDATION_FAILED' },
      }),
    );

    expect(result).toBe(requestError);
  });
});
