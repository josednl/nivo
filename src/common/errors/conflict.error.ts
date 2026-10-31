import { AppError } from './app-error.js';

export class ConflictError extends AppError {
  readonly code = 'CONFLICT' as const;

  constructor(message = 'Conflict', details?: Record<string, unknown>) {
    super(message, details);
  }
}
