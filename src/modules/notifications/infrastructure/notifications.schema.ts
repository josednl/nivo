import { sql } from 'drizzle-orm';
import { check, index, pgTable, text, timestamp } from 'drizzle-orm/pg-core';
import { user } from '#modules/auth/index.js';

export const notifications = pgTable(
  'notifications',
  {
    id: text('id').primaryKey(),
    recipientId: text('recipient_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    actorId: text('actor_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    type: text('type').notNull(),
    postId: text('post_id'),
    readAt: timestamp('read_at'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    index('notifications_recipient_created_idx').on(table.recipientId, table.createdAt, table.id),
    index('notifications_post_idx').on(table.postId),
    check('notifications_no_self', sql`${table.recipientId} <> ${table.actorId}`),
    check(
      'notifications_target_shape',
      sql`(${table.type} = 'follow' and ${table.postId} is null) or (${table.type} in ('like', 'comment') and ${table.postId} is not null)`,
    ),
  ],
);

export type NotificationRow = typeof notifications.$inferSelect;
export type NewNotification = typeof notifications.$inferInsert;
