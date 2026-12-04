import { AppError } from '#common/errors/app-error.js';

export class SelfFollowError extends AppError {
  readonly code = 'VALIDATION_FAILED';

  constructor(followerId: string, followingId: string) {
    super(`User ${followerId} cannot follow themselves`, {
      followerId,
      followingId,
    });
  }
}
