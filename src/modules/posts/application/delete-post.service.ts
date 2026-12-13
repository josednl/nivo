import { Injectable } from '@nestjs/common';
import { ForbiddenError, NotFoundError } from '#common/errors/index.js';
import { DeletePostNotificationsService } from '#modules/notifications/index.js';
import { PostsRepository } from '../infrastructure/posts.repository.js';

export interface DeletePostViewer {
  id: string;
  name: string;
}

@Injectable()
export class DeletePostService {
  constructor(
    private readonly repository: PostsRepository,
    private readonly notifications: DeletePostNotificationsService,
  ) {}

  async delete(viewer: DeletePostViewer, id: string): Promise<string> {
    const existing = await this.repository.findById(id);
    if (!existing) {
      throw new NotFoundError('Post not found', { id });
    }
    if (existing.authorId !== viewer.id) {
      throw new ForbiddenError('Only the author can delete this post', { id });
    }
    await this.repository.transaction(async (tx) => {
      await this.repository.delete(id, tx);
      await this.notifications.deleteByPost(id, tx);
    });
    return id;
  }
}
