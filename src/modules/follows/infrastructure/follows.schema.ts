import { index, check, pgTable, primaryKey, text, timestamp } from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';
import { user } from '#modules/auth/index.js';

export const follows = pgTable(
  'follows',
  {
    followerId: text('follower_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    followingId: text('following_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.followerId, table.followingId] }),
    index('follows_following_created_idx').on(table.followingId, table.createdAt),
    index('follows_follower_created_idx').on(table.followerId, table.createdAt),
    check('follows_no_self_follow',sql`${table.followerId} <> ${table.followingId}`,),
  ],
);
