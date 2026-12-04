import { unwrapResolverError } from '@apollo/server/errors';
import { Logger } from '@nestjs/common';
import type { GraphQLFormattedError } from 'graphql';
import { ZodError } from 'zod';
import { AppError, type ErrorCode } from './app-error.js';
import { isUniqueViolation } from './unique-violation.js';
import { isCheckViolation } from './check-violation.js';

const logger = new Logger('GraphQLFormatError');

function toFormattedError(
  formattedError: GraphQLFormattedError,
  code: ErrorCode,
  message: string,
  details?: Record<string, unknown>,
): GraphQLFormattedError {
  return {
    ...formattedError,
    message,
    extensions: {
      code,
      ...(details ? { details } : {}),
    },
  };
}

function isGraphQLRequestError(formattedError: GraphQLFormattedError): boolean {
  const code = formattedError.extensions?.code;

  return typeof code === 'string' && code.startsWith('GRAPHQL_');
}

function unwrapOriginalError(error: unknown): unknown {
  const unwrapped = unwrapResolverError(error);

  if (
    typeof unwrapped === 'object' &&
    unwrapped !== null &&
    'originalError' in unwrapped &&
    (unwrapped as { originalError?: unknown }).originalError instanceof Error
  ) {
    return (unwrapped as { originalError: Error }).originalError;
  }

  return unwrapped;
}

export function formatError(
  formattedError: GraphQLFormattedError,
  error: unknown,
): GraphQLFormattedError {
  const originalError = unwrapOriginalError(error);

  if (originalError instanceof AppError) {
    return toFormattedError(
      formattedError,
      originalError.code,
      originalError.message,
      originalError.details,
    );
  }

  if (originalError instanceof ZodError) {
    return toFormattedError(formattedError, 'VALIDATION_FAILED', 'Validation failed', {
      issues: originalError.issues.map((issue) => ({
        path: issue.path.map(String).join('.'),
        message: issue.message,
      })),
    });
  }

  if (isGraphQLRequestError(formattedError)) {
    return formattedError;
  }

  if (isUniqueViolation(originalError)) {
    return toFormattedError(formattedError, 'CONFLICT', 'Conflict');
  }

  if (isCheckViolation(originalError)) {
    return toFormattedError(formattedError, 'VALIDATION_FAILED', 'Validation failed');
  }

  logger.error(
    'Unhandled GraphQL error',
    originalError instanceof Error ? originalError.stack : String(originalError),
  );

  return toFormattedError(formattedError, 'INTERNAL_ERROR', 'Internal server error');
}
