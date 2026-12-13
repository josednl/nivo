import { Inject, Injectable } from '@nestjs/common';
import { asc, eq } from 'drizzle-orm';
import {
  DATABASE_CONNECTION,
  db,
  type DbHandle,
  type Transaction,
} from '#common/database/index.js';
import { comments } from './comments.schema.js';

export type CommentRow = typeof comments.$inferSelect;

@Injectable()
export class CommentsRepository {
  constructor(@Inject(DATABASE_CONNECTION) private readonly database: typeof db) {}

  private connection(tx?: DbHandle): DbHandle {
    return tx ?? this.database;
  }

  async transaction<T>(work: (tx: Transaction) => Promise<T>): Promise<T> {
    return this.database.transaction(work);
  }

  async insert(
    comment: { id: string; postId: string; authorId: string; content: string },
    tx?: DbHandle,
  ): Promise<CommentRow> {
    const rows = await this.connection(tx).insert(comments).values(comment).returning();
    return rows[0];
  }

  async findById(id: string, tx?: DbHandle): Promise<CommentRow | undefined> {
    const rows = await this.connection(tx)
      .select()
      .from(comments)
      .where(eq(comments.id, id))
      .limit(1);
    return rows[0];
  }

  async listByPostId(
    postId: string,
    offset: number,
    limit: number,
    tx?: DbHandle,
  ): Promise<CommentRow[]> {
    return this.connection(tx)
      .select()
      .from(comments)
      .where(eq(comments.postId, postId))
      .orderBy(asc(comments.createdAt), asc(comments.id))
      .limit(limit)
      .offset(offset);
  }

  async delete(id: string, tx?: DbHandle): Promise<void> {
    await this.connection(tx).delete(comments).where(eq(comments.id, id));
  }
}
