import { Inject, Injectable } from '@nestjs/common';
import {
  DATABASE_CONNECTION,
  db,
  type DbHandle,
  type Transaction,
} from '#common/database/index.js';
import { eq } from 'drizzle-orm';
import { notifications } from './notifications.schema.js';

export type NotificationRow = typeof notifications.$inferSelect;

@Injectable()
export class NotificationsRepository {
  constructor(@Inject(DATABASE_CONNECTION) private readonly database: typeof db) {}

  private connection(tx?: DbHandle): DbHandle {
    return tx ?? this.database;
  }

  async transaction<T>(work: (tx: Transaction) => Promise<T>): Promise<T> {
    return this.database.transaction(work);
  }

  async insert(
    notification: {
      id: string;
      recipientId: string;
      actorId: string;
      type: string;
      postId: string | null;
    },
    tx?: DbHandle,
  ): Promise<NotificationRow> {
    const rows = await this.connection(tx).insert(notifications).values(notification).returning();
    return rows[0];
  }

  async deleteByPostId(postId: string, tx?: DbHandle): Promise<void> {
    await this.connection(tx).delete(notifications).where(eq(notifications.postId, postId));
  }
}
