import { Injectable } from '@nestjs/common';
import { NotificationsRepository } from '../infrastructure/notifications.repository.js';

export interface CountUnreadNotificationsViewer {
  id: string;
}

@Injectable()
export class CountUnreadNotificationsService {
  constructor(private readonly repository: NotificationsRepository) {}

  async count(viewer: CountUnreadNotificationsViewer): Promise<number> {
    return this.repository.countUnreadByRecipient(viewer.id);
  }
}
