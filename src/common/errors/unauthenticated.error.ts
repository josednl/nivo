import { AppError } from './app-error.js';

export class UnauthenticatedError extends AppError {
  readonly code = 'UNAUTHENTICATED' as const;

  constructor(message = 'Authentication required', details?: Record<string, unknown>) {
    super(message, details);
  }
}
