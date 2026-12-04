import { AppError } from './app-error.js';

export class CheckError extends AppError {
  readonly code = 'VALIDATION_FAILED';

  constructor(message: string) {
    super(message);
  }
}
