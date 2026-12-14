import { describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';
import { NotFoundError } from '#common/errors/index.js';
import { composePostsModule } from '#modules/posts/compose.js';
import { composeNotificationsModule } from '#modules/notifications/compose.js';
import { db } from '#common/database/index.js';
import { user } from '#modules/auth/index.js';
import { posts } from '#modules/posts/index.js';
import { notifications } from '#modules/notifications/index.js';
import { DeletePostService } from '#modules/posts/index.js';
import {
  ListNotificationsService,
  CountUnreadNotificationsService,
  MarkNotificationReadService,
  MarkAllNotificationsReadService,
} from '#modules/notifications/index.js';

describe('notifications integration', () => {
  beforeEach(async () => {
    await db.delete(user);
  });

  it('rejects a notification addressed to its own actor', async () => {
    await db.insert(user).values({ id: 'alice', name: 'Alice', email: 'alice@example.com' });

    await expect(
      db.insert(notifications).values({
        id: 'n1',
        recipientId: 'alice',
        actorId: 'alice',
        type: 'like',
        postId: 'p1',
      }),
    ).rejects.toMatchObject({ cause: { code: '23514' } });
  });

  it('rejects a like/comment notification without a post target', async () => {
    await db.insert(user).values({ id: 'alice', name: 'Alice', email: 'alice@example.com' });
    await db.insert(user).values({ id: 'bob', name: 'Bob', email: 'bob@example.com' });

    await expect(
      db.insert(notifications).values({
        id: 'n1',
        recipientId: 'bob',
        actorId: 'alice',
        type: 'like',
        postId: null,
      }),
    ).rejects.toMatchObject({ cause: { code: '23514' } });
  });

  it('rejects a follow notification with a post target', async () => {
    await db.insert(user).values({ id: 'alice', name: 'Alice', email: 'alice@example.com' });
    await db.insert(user).values({ id: 'bob', name: 'Bob', email: 'bob@example.com' });

    await expect(
      db.insert(notifications).values({
        id: 'n1',
        recipientId: 'bob',
        actorId: 'alice',
        type: 'follow',
        postId: 'p1',
      }),
    ).rejects.toMatchObject({ cause: { code: '23514' } });
  });

  it('cascades deletes when the recipient user is removed', async () => {
    await db.insert(user).values({ id: 'alice', name: 'Alice', email: 'alice@example.com' });
    await db.insert(user).values({ id: 'bob', name: 'Bob', email: 'bob@example.com' });
    await db.insert(notifications).values({
      id: 'n1',
      recipientId: 'bob',
      actorId: 'alice',
      type: 'follow',
    });

    await db.delete(user).where(eq(user.id, 'bob'));

    const rows = await db.select().from(notifications).where(eq(notifications.recipientId, 'bob'));
    expect(rows).toHaveLength(0);
  });

  it('cascades deletes when the actor user is removed', async () => {
    await db.insert(user).values({ id: 'alice', name: 'Alice', email: 'alice@example.com' });
    await db.insert(user).values({ id: 'bob', name: 'Bob', email: 'bob@example.com' });
    await db.insert(notifications).values({
      id: 'n1',
      recipientId: 'bob',
      actorId: 'alice',
      type: 'follow',
    });

    await db.delete(user).where(eq(user.id, 'alice'));

    const rows = await db.select().from(notifications).where(eq(notifications.actorId, 'alice'));
    expect(rows).toHaveLength(0);
  });

  it('removes the notifications of a post when the post is deleted', async () => {
    await db.insert(user).values({ id: 'alice', name: 'Alice', email: 'alice@example.com' });
    await db.insert(user).values({ id: 'bob', name: 'Bob', email: 'bob@example.com' });
    await db.insert(posts).values({ id: 'p1', authorId: 'alice', content: 'hello' });
    await db.insert(notifications).values({
      id: 'n1',
      recipientId: 'bob',
      actorId: 'alice',
      type: 'like',
      postId: 'p1',
    });

    const moduleRef = await composePostsModule().compile();
    const deletePost = moduleRef.get(DeletePostService);

    await deletePost.delete({ id: 'alice', name: 'Alice' }, 'p1');

    const rows = await db.select().from(notifications).where(eq(notifications.postId, 'p1'));
    expect(rows).toHaveLength(0);
  });

  it('lists only the recipient notifications, newest first', async () => {
    await db.insert(user).values({ id: 'bob', name: 'Bob', email: 'bob@example.com' });
    await db.insert(user).values({ id: 'carol', name: 'Carol', email: 'carol@example.com' });
    await db.insert(user).values({ id: 'alice', name: 'Alice', email: 'alice@example.com' });

    await db.insert(notifications).values([
      {
        id: 'n1',
        recipientId: 'bob',
        actorId: 'alice',
        type: 'like',
        postId: 'p1',
        createdAt: new Date('2026-01-03'),
      },
      {
        id: 'n2',
        recipientId: 'bob',
        actorId: 'alice',
        type: 'follow',
        createdAt: new Date('2026-01-01'),
      },
      {
        id: 'n3',
        recipientId: 'carol',
        actorId: 'alice',
        type: 'like',
        postId: 'p2',
        createdAt: new Date('2026-01-02'),
      },
    ]);

    const moduleRef = await composeNotificationsModule().compile();
    const listNotifications = moduleRef.get(ListNotificationsService);

    const rows = await listNotifications.list({ id: 'bob' }, 0, 10);

    expect(rows.map((r) => r.id)).toEqual(['n1', 'n2']);
  });

  it('counts only unread notifications for the recipient', async () => {
    await db.insert(user).values({ id: 'bob', name: 'Bob', email: 'bob@example.com' });
    await db.insert(user).values({ id: 'carol', name: 'Carol', email: 'carol@example.com' });
    await db.insert(user).values({ id: 'alice', name: 'Alice', email: 'alice@example.com' });

    await db.insert(notifications).values([
      { id: 'n1', recipientId: 'bob', actorId: 'alice', type: 'like', postId: 'p1' },
      { id: 'n2', recipientId: 'bob', actorId: 'alice', type: 'follow', readAt: new Date() },
      { id: 'n3', recipientId: 'carol', actorId: 'alice', type: 'like', postId: 'p2' },
    ]);

    const moduleRef = await composeNotificationsModule().compile();
    const countUnreadNotifications = moduleRef.get(CountUnreadNotificationsService);

    expect(await countUnreadNotifications.count({ id: 'bob' })).toBe(1);
    expect(await countUnreadNotifications.count({ id: 'carol' })).toBe(1);
  });

  it('marks a notification as read, is idempotent, and rejects foreign ids', async () => {
    await db.insert(user).values({ id: 'bob', name: 'Bob', email: 'bob@example.com' });
    await db.insert(user).values({ id: 'carol', name: 'Carol', email: 'carol@example.com' });
    await db.insert(user).values({ id: 'alice', name: 'Alice', email: 'alice@example.com' });

    await db
      .insert(notifications)
      .values({ id: 'n1', recipientId: 'bob', actorId: 'alice', type: 'like', postId: 'p1' });

    const moduleRef = await composeNotificationsModule().compile();
    const markNotificationRead = moduleRef.get(MarkNotificationReadService);

    const updated = await markNotificationRead.mark({ id: 'bob' }, 'n1');
    expect(updated.readAt).not.toBeNull();

    const again = await markNotificationRead.mark({ id: 'bob' }, 'n1');
    expect(again.readAt).toEqual(updated.readAt);

    await expect(markNotificationRead.mark({ id: 'carol' }, 'n1')).rejects.toBeInstanceOf(
      NotFoundError,
    );
    await expect(markNotificationRead.mark({ id: 'bob' }, 'missing')).rejects.toBeInstanceOf(
      NotFoundError,
    );
  });

  it('marks all unread notifications for the viewer only', async () => {
    await db.insert(user).values({ id: 'bob', name: 'Bob', email: 'bob@example.com' });
    await db.insert(user).values({ id: 'carol', name: 'Carol', email: 'carol@example.com' });
    await db.insert(user).values({ id: 'alice', name: 'Alice', email: 'alice@example.com' });

    await db.insert(notifications).values([
      { id: 'n1', recipientId: 'bob', actorId: 'alice', type: 'like', postId: 'p1' },
      {
        id: 'n2',
        recipientId: 'bob',
        actorId: 'alice',
        type: 'follow',
        createdAt: new Date('2026-01-01'),
      },
      { id: 'n3', recipientId: 'carol', actorId: 'alice', type: 'like', postId: 'p2' },
    ]);

    const moduleRef = await composeNotificationsModule().compile();
    const markAllNotificationsRead = moduleRef.get(MarkAllNotificationsReadService);
    const countUnreadNotifications = moduleRef.get(CountUnreadNotificationsService);

    const marked = await markAllNotificationsRead.markAll({ id: 'bob' });
    expect(marked).toBe(2);
    expect(await countUnreadNotifications.count({ id: 'bob' })).toBe(0);
    expect(await countUnreadNotifications.count({ id: 'carol' })).toBe(1);
  });
});
