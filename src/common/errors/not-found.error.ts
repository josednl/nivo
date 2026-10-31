import { AppError } from './app-error.js';

export class NotFoundError extends AppError {
  readonly code = 'NOT_FOUND' as const;

  constructor(message = 'Resource not found', details?: Record<string, unknown>) {
    super(message, details);
  }
}
