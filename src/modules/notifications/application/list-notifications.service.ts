import { Injectable } from '@nestjs/common';
import { NotificationsRepository } from '../infrastructure/notifications.repository.js';

export interface ListNotificationsViewer {
  id: string;
}

@Injectable()
export class ListNotificationsService {
  constructor(private readonly repository: NotificationsRepository) {}

  async list(viewer: ListNotificationsViewer, offset: number, limit: number) {
    return this.repository.listByRecipient(viewer.id, offset, limit);
  }
}
