import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { type DbHandle } from '#common/database/index.js';
import { NotificationsRepository } from '../infrastructure/notifications.repository.js';

export type NotificationType = 'follow' | 'like' | 'comment';

export interface CreateNotificationInput {
  recipientId: string;
  actorId: string;
  type: NotificationType;
  postId?: string | null;
}

@Injectable()
export class CreateNotificationService {
  constructor(private readonly repository: NotificationsRepository) {}

  async create(input: CreateNotificationInput, tx?: DbHandle): Promise<void> {
    if (input.recipientId === input.actorId) {
      return;
    }

    await this.repository.insert(
      {
        id: randomUUID(),
        recipientId: input.recipientId,
        actorId: input.actorId,
        type: input.type,
        postId: input.postId ?? null,
      },
      tx,
    );
  }
}
