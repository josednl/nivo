import { Injectable } from '@nestjs/common';
import { NotFoundError } from '#common/errors/index.js';
import { NotificationsRepository } from '../infrastructure/notifications.repository.js';

export interface MarkNotificationReadViewer {
  id: string;
}

export type Notification = {
  id: string;
  recipientId: string;
  actorId: string;
  type: string;
  postId: string | null;
  readAt: Date | null;
  createdAt: Date;
};

@Injectable()
export class MarkNotificationReadService {
  constructor(private readonly repository: NotificationsRepository) {}

  async mark(viewer: MarkNotificationReadViewer, id: string): Promise<Notification> {
    const existing = await this.repository.findById(id);
    if (!existing || existing.recipientId !== viewer.id) {
      throw new NotFoundError('Notification not found', { id });
    }
    if (existing.readAt) {
      return existing;
    }

    const updated = await this.repository.markRead(id, new Date());
    if (!updated) {
      throw new NotFoundError('Notification not found', { id });
    }
    return updated;
  }
}
