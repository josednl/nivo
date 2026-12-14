import { Inject, Injectable } from '@nestjs/common';
import {
  DATABASE_CONNECTION,
  db,
  type DbHandle,
  type Transaction,
} from '#common/database/index.js';
import { and, desc, eq, isNull, sql } from 'drizzle-orm';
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

  async findById(id: string, tx?: DbHandle): Promise<NotificationRow | undefined> {
    const rows = await this.connection(tx)
      .select()
      .from(notifications)
      .where(eq(notifications.id, id))
      .limit(1);
    return rows[0];
  }

  async listByRecipient(
    recipientId: string,
    offset: number,
    limit: number,
    tx?: DbHandle,
  ): Promise<NotificationRow[]> {
    return this.connection(tx)
      .select()
      .from(notifications)
      .where(eq(notifications.recipientId, recipientId))
      .orderBy(desc(notifications.createdAt), desc(notifications.id))
      .limit(limit)
      .offset(offset);
  }

  async countUnreadByRecipient(recipientId: string, tx?: DbHandle): Promise<number> {
    const rows = await this.connection(tx)
      .select({ value: sql<number>`count(*)::int` })
      .from(notifications)
      .where(and(eq(notifications.recipientId, recipientId), isNull(notifications.readAt)));
    return Number(rows[0]?.value ?? 0);
  }

  async markRead(id: string, readAt: Date, tx?: DbHandle): Promise<NotificationRow | undefined> {
    const rows = await this.connection(tx)
      .update(notifications)
      .set({ readAt })
      .where(and(eq(notifications.id, id), isNull(notifications.readAt)))
      .returning();
    return rows[0];
  }

  async markAllRead(recipientId: string, readAt: Date, tx?: DbHandle): Promise<number> {
    const rows = await this.connection(tx)
      .update(notifications)
      .set({ readAt })
      .where(and(eq(notifications.recipientId, recipientId), isNull(notifications.readAt)))
      .returning({ id: notifications.id });
    return rows.length;
  }
}
