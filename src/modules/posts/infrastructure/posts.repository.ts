import { Inject, Injectable } from '@nestjs/common';
import {
  DATABASE_CONNECTION,
  db,
  type DbHandle,
  type Transaction,
} from '#common/database/index.js';
import { desc, eq, inArray } from 'drizzle-orm';
import { posts } from './posts.schema.js';

export type PostRow = typeof posts.$inferSelect;
export type NewPost = typeof posts.$inferInsert;
export type PostPatch = Partial<Pick<PostRow, 'content'>>;

@Injectable()
export class PostsRepository {
  constructor(@Inject(DATABASE_CONNECTION) private readonly database: typeof db) {}

  private connection(tx?: DbHandle): DbHandle {
    return tx ?? this.database;
  }

  async transaction<T>(work: (tx: Transaction) => Promise<T>): Promise<T> {
    return this.database.transaction(work);
  }

  async findById(id: string, tx?: DbHandle): Promise<PostRow | undefined> {
    const rows = await this.connection(tx).select().from(posts).where(eq(posts.id, id)).limit(1);
    return rows[0];
  }

  async listFeed(
    authorIds: string[],
    offset: number,
    limit: number,
    tx?: DbHandle,
  ): Promise<PostRow[]> {
    if (authorIds.length === 0) {
      return [];
    }
    return this.connection(tx)
      .select()
      .from(posts)
      .where(inArray(posts.authorId, authorIds))
      .orderBy(desc(posts.createdAt), desc(posts.id))
      .limit(limit)
      .offset(offset);
  }

  async insert(post: NewPost, tx?: DbHandle): Promise<PostRow> {
    const rows = await this.connection(tx).insert(posts).values(post).returning();
    return rows[0];
  }

  async update(id: string, patch: PostPatch, tx?: DbHandle): Promise<PostRow | undefined> {
    const rows = await this.connection(tx)
      .update(posts)
      .set(patch)
      .where(eq(posts.id, id))
      .returning();
    return rows[0];
  }

  async delete(id: string, tx?: DbHandle): Promise<void> {
    await this.connection(tx).delete(posts).where(eq(posts.id, id));
  }
}
