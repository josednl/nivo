import { describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';
import { composePostsModule } from '#modules/posts/compose.js';
import { db } from '#common/database/index.js';
import { user } from '#modules/auth/index.js';
import { posts } from '#modules/posts/index.js';
import { notifications } from '#modules/notifications/index.js';
import { DeletePostService } from '#modules/posts/index.js';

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
});
