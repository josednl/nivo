import { Inject, Injectable } from '@nestjs/common';
import { and, desc, eq } from 'drizzle-orm';
import {
  DATABASE_CONNECTION,
  db,
  type DbHandle,
  type Transaction,
} from '#common/database/index.js';
import { follows } from './follows.schema.js';

export type FollowRow = typeof follows.$inferSelect;

@Injectable()
export class FollowsRepository {
  constructor(@Inject(DATABASE_CONNECTION) private readonly database: typeof db) {}

  private connection(tx?: DbHandle): DbHandle {
    return tx ?? this.database;
  }

  async transaction<T>(work: (tx: Transaction) => Promise<T>): Promise<T> {
    return this.database.transaction(work);
  }

  async insert(followerId: string, followingId: string, tx?: DbHandle): Promise<FollowRow> {
    const rows = await this.connection(tx)
      .insert(follows)
      .values({ followerId, followingId })
      .returning();
    return rows[0];
  }

  async findByPair(
    followerId: string,
    followingId: string,
    tx?: DbHandle,
  ): Promise<FollowRow | undefined> {
    const rows = await this.connection(tx)
      .select()
      .from(follows)
      .where(and(eq(follows.followerId, followerId), eq(follows.followingId, followingId)))
      .limit(1);
    return rows[0];
  }

  async deleteByPair(followerId: string, followingId: string, tx?: DbHandle): Promise<void> {
    await this.connection(tx)
      .delete(follows)
      .where(and(eq(follows.followerId, followerId), eq(follows.followingId, followingId)));
  }

  async listFollowingIds(followerId: string, tx?: DbHandle): Promise<string[]> {
    const rows = await this.connection(tx)
      .select({ id: follows.followingId })
      .from(follows)
      .where(eq(follows.followerId, followerId));
    return rows.map((row) => row.id);
  }

  async listFollowers(
    followingId: string,
    offset: number,
    limit: number,
    tx?: DbHandle,
  ): Promise<FollowRow[]> {
    return this.connection(tx)
      .select()
      .from(follows)
      .where(eq(follows.followingId, followingId))
      .orderBy(desc(follows.createdAt))
      .limit(limit)
      .offset(offset);
  }

  async listFollowing(
    followerId: string,
    offset: number,
    limit: number,
    tx?: DbHandle,
  ): Promise<FollowRow[]> {
    return this.connection(tx)
      .select()
      .from(follows)
      .where(eq(follows.followerId, followerId))
      .orderBy(desc(follows.createdAt))
      .limit(limit)
      .offset(offset);
  }
}
