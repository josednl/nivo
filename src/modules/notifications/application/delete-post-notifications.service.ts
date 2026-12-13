import { Injectable } from '@nestjs/common';
import { type DbHandle } from '#common/database/index.js';
import { NotificationsRepository } from '../infrastructure/notifications.repository.js';

@Injectable()
export class DeletePostNotificationsService {
  constructor(private readonly repository: NotificationsRepository) {}

  async deleteByPost(postId: string, tx?: DbHandle): Promise<void> {
    await this.repository.deleteByPostId(postId, tx);
  }
}
