import { Injectable } from '@nestjs/common';
import { NotificationsRepository } from '../infrastructure/notifications.repository.js';

export interface MarkAllNotificationsReadViewer {
  id: string;
}

@Injectable()
export class MarkAllNotificationsReadService {
  constructor(private readonly repository: NotificationsRepository) {}

  async markAll(viewer: MarkAllNotificationsReadViewer): Promise<number> {
    return this.repository.markAllRead(viewer.id, new Date());
  }
}
