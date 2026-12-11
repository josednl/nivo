import { index, pgTable, text, timestamp } from 'drizzle-orm/pg-core';
import { posts } from '#modules/posts/index.js';
import { user } from '#modules/auth/index.js';

export const comments = pgTable(
  'comments',
  {
    id: text('id').primaryKey(),
    postId: text('post_id')
      .notNull()
      .references(() => posts.id, { onDelete: 'cascade' }),
    authorId: text('author_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    content: text('content').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('comments_post_created_idx').on(table.postId, table.createdAt, table.id)],
);
