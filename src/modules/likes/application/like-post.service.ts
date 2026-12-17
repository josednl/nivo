import { Injectable } from '@nestjs/common';
import { GetPostService } from '#modules/posts/index.js';
import { CreateNotificationService } from '#modules/notifications/index.js';
import { RealtimePublisher } from '#modules/realtime/index.js';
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
  constructor(
    private readonly repository: LikesRepository,
    private readonly getPost: GetPostService,
    private readonly notifications: CreateNotificationService,
    private readonly realtime: RealtimePublisher,
  ) {}

  async like(viewer: LikeViewer, input: LikeInput) {
    const userId = viewer.id;
    const postId = input.postId;

    const existing = await this.repository.findByPair(userId, postId);
    if (existing) {
      return { postId, likeCount: await this.repository.countByPostId(postId) };
    }

    try {
      const { notification, likeCount } = await this.repository.transaction(async (tx) => {
        await this.repository.insert(userId, postId, tx);
        const post = await this.getPost.get(postId, tx);
        const notification = await this.notifications.create(
          { recipientId: post.authorId, actorId: userId, type: 'like', postId },
          tx,
        );
        return {
          notification,
          likeCount: await this.repository.countByPostId(postId, tx),
        };
      });

      if (notification) {
        this.realtime.emitNotificationCreated(notification);
      }
      this.realtime.emitPostLikeCountUpdated({ postId, likeCount });
      return { postId, likeCount };
    } catch (error) {
      if (isUniqueViolation(error)) {
        // race condition: another request won; its transaction created the notification.
        return { postId, likeCount: await this.repository.countByPostId(postId) };
      }
      if (isForeignKeyViolation(error)) {
        throw new NotFoundError('Post not found', { postId });
      }
      throw error;
    }
  }
}
