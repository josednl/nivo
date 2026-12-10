import { index, pgTable, primaryKey, text, timestamp } from 'drizzle-orm/pg-core';
import { posts } from '#modules/posts/index.js';
import { user } from '#modules/auth/index.js';

export const likes = pgTable(
  'likes',
  {
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    postId: text('post_id')
      .notNull()
      .references(() => posts.id, { onDelete: 'cascade' }),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.userId, table.postId] }),
    index('likes_post_idx').on(table.postId),
  ],
);
