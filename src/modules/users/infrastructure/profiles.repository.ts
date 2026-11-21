import { Inject, Injectable } from '@nestjs/common';
import { DATABASE_CONNECTION, db } from '#common/database/index.js';
import { eq } from 'drizzle-orm';
import { userProfiles } from './profiles.schema.js';

export type ProfileRow = typeof userProfiles.$inferSelect;
export type NewProfile = typeof userProfiles.$inferInsert;
export type ProfilePatch = Partial<Pick<ProfileRow, 'handle' | 'displayName' | 'bio'>>;

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];
export type DbHandle = typeof db | Transaction;

@Injectable()
export class ProfilesRepository {
  constructor(@Inject(DATABASE_CONNECTION) private readonly database: typeof db) {}

  private connection(tx?: DbHandle): DbHandle {
    return tx ?? this.database;
  }

  async findByHandle(handle: string, tx?: DbHandle): Promise<ProfileRow | undefined> {
    const rows = await this.connection(tx)
      .select()
      .from(userProfiles)
      .where(eq(userProfiles.handle, handle))
      .limit(1);
    return rows[0];
  }

  async findByUserId(userId: string, tx?: DbHandle): Promise<ProfileRow | undefined> {
    const rows = await this.connection(tx)
      .select()
      .from(userProfiles)
      .where(eq(userProfiles.userId, userId))
      .limit(1);
    return rows[0];
  }

  async insert(profile: NewProfile, tx?: DbHandle): Promise<ProfileRow> {
    const rows = await this.connection(tx).insert(userProfiles).values(profile).returning();
    return rows[0];
  }

  async update(userId: string, patch: ProfilePatch, tx?: DbHandle): Promise<ProfileRow> {
    const rows = await this.connection(tx)
      .update(userProfiles)
      .set(patch)
      .where(eq(userProfiles.userId, userId))
      .returning();
    return rows[0];
  }
}
