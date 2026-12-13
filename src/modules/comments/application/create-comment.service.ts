import { Injectable } from '@nestjs/common';
import { GetPostService } from '#modules/posts/index.js';
import { CreateNotificationService } from '#modules/notifications/index.js';
import { NotFoundError } from '#common/errors/index.js';
import { isForeignKeyViolation } from '#common/errors/index.js';
import { randomUUID } from 'node:crypto';
import { CommentsRepository } from '../infrastructure/comments.repository.js';

export interface CreateCommentInput {
  postId: string;
  content: string;
}

export interface CreateCommentViewer {
  id: string;
  name: string;
}

@Injectable()
export class CreateCommentService {
  constructor(
    private readonly repository: CommentsRepository,
    private readonly getPost: GetPostService,
    private readonly notifications: CreateNotificationService,
  ) {}

  async create(viewer: CreateCommentViewer, input: CreateCommentInput) {
    const postId = input.postId;

    try {
      return await this.repository.transaction(async (tx) => {
        const row = await this.repository.insert(
          {
            id: randomUUID(),
            postId,
            authorId: viewer.id,
            content: input.content,
          },
          tx,
        );
        const post = await this.getPost.get(postId, tx);
        await this.notifications.create(
          { recipientId: post.authorId, actorId: viewer.id, type: 'comment', postId },
          tx,
        );
        return row;
      });
    } catch (error) {
      if (isForeignKeyViolation(error)) {
        throw new NotFoundError('Post not found', { postId });
      }
      throw error;
    }
  }
}
