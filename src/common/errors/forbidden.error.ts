import { AppError } from './app-error.js';

export class ForbiddenError extends AppError {
  readonly code = 'FORBIDDEN' as const;

  constructor(message = 'Forbidden', details?: Record<string, unknown>) {
    super(message, details);
  }
}
