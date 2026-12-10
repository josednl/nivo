import { Injectable } from '@nestjs/common';
import { NotFoundError } from '#common/errors/index.js';
import { isForeignKeyViolation, isUniqueViolation } from '#common/errors/index.js';
import { LikesRepository } from '../infrastructure/likes.repository.js';

export interface LikeInput {
  postId: string;
}

export interface LikeViewer {
  id: string;
}

@Injectable()
export class LikePostService {
  constructor(private readonly repository: LikesRepository) {}

  async like(viewer: LikeViewer, input: LikeInput) {
    const userId = viewer.id;
    const postId = input.postId;

    const existing = await this.repository.findByPair(userId, postId);
    if (!existing) {
      try {
        await this.repository.insert(userId, postId);
      } catch (error) {
        if (isUniqueViolation(error)) {
          // race condition: another request has already liked it; it is counted below.
        } else if (isForeignKeyViolation(error)) {
          throw new NotFoundError('Post not found', { postId });
        } else {
          throw error;
        }
      }
    }

    const likeCount = await this.repository.countByPostId(postId);
    return { postId, likeCount };
  }
}
