import { Inject, Injectable } from '@nestjs/common';
import { and, eq, sql } from 'drizzle-orm';
import {
  DATABASE_CONNECTION,
  db,
  type DbHandle,
  type Transaction,
} from '#common/database/index.js';
import { likes } from './likes.schema.js';

export type LikeRow = typeof likes.$inferSelect;

@Injectable()
export class LikesRepository {
  constructor(@Inject(DATABASE_CONNECTION) private readonly database: typeof db) {}

  private connection(tx?: DbHandle): DbHandle {
    return tx ?? this.database;
  }

  async transaction<T>(work: (tx: Transaction) => Promise<T>): Promise<T> {
    return this.database.transaction(work);
  }

  async insert(userId: string, postId: string, tx?: DbHandle): Promise<LikeRow> {
    const rows = await this.connection(tx).insert(likes).values({ userId, postId }).returning();
    return rows[0];
  }

  async findByPair(userId: string, postId: string, tx?: DbHandle): Promise<LikeRow | undefined> {
    const rows = await this.connection(tx)
      .select()
      .from(likes)
      .where(and(eq(likes.userId, userId), eq(likes.postId, postId)))
      .limit(1);
    return rows[0];
  }

  async deleteByPair(userId: string, postId: string, tx?: DbHandle): Promise<void> {
    await this.connection(tx)
      .delete(likes)
      .where(and(eq(likes.userId, userId), eq(likes.postId, postId)));
  }

  async countByPostId(postId: string, tx?: DbHandle): Promise<number> {
    const rows = await this.connection(tx)
      .select({ value: sql<number>`count(*)::int` })
      .from(likes)
      .where(eq(likes.postId, postId));
    return Number(rows[0]?.value ?? 0);
  }
}
