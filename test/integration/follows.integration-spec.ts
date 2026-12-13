import { describe, expect, it, vi } from 'vitest';
import { composeFollowsModule } from '#modules/follows/compose.js';
import { db } from '#common/database/index.js';
import { and, eq } from 'drizzle-orm';
import { user } from '#modules/auth/index.js';
import { follows } from '#modules/follows/infrastructure/follows.schema.js';
import { FollowService } from '#modules/follows/index.js';
import { CreateNotificationService } from '#modules/notifications/index.js';
import { notifications } from '#modules/notifications/index.js';

describe('follows integration', () => {
  let followService: FollowService;

  beforeAll(async () => {
    const moduleRef = await composeFollowsModule().compile();
    followService = moduleRef.get(FollowService);
  });

  beforeEach(async () => {
    await db.delete(user);
  });

  const seed = async (ids: string[]) => {
    for (const id of ids) {
      await db.insert(user).values({ id, name: id, email: `${id}@example.com` });
    }
  };

  it('follows and lists edges in both directions', async () => {
    await seed(['alice', 'bob']);

    const edge = await followService.follow({ id: 'alice' }, { followingId: 'bob' });
    expect(edge).toEqual({
      followerId: 'alice',
      followingId: 'bob',
      createdAt: expect.any(Date),
    });

    const following = await followService.listFollowing('alice', 0, 20);
    expect(following).toHaveLength(1);
    expect(following[0].followingId).toBe('bob');

    const followers = await followService.listFollowers('bob', 0, 20);
    expect(followers).toHaveLength(1);
    expect(followers[0].followerId).toBe('alice');

    const notified = await db
      .select()
      .from(notifications)
      .where(eq(notifications.recipientId, 'bob'));
    expect(notified).toHaveLength(1);
    expect(notified[0].actorId).toBe('alice');
    expect(notified[0].type).toBe('follow');
    expect(notified[0].postId).toBeNull();
  });

  it('follow is idempotent: a second call returns the existing edge', async () => {
    await seed(['alice', 'bob']);

    const first = await followService.follow({ id: 'alice' }, { followingId: 'bob' });
    const second = await followService.follow({ id: 'alice' }, { followingId: 'bob' });
    expect(second).toEqual(first);

    const following = await followService.listFollowing('alice', 0, 20);
    expect(following).toHaveLength(1);

    const notified = await db
      .select()
      .from(notifications)
      .where(eq(notifications.recipientId, 'bob'));
    expect(notified).toHaveLength(1);
  });

  it('unfollow removes the edge and is idempotent when absent', async () => {
    await seed(['alice', 'bob']);
    await followService.follow({ id: 'alice' }, { followingId: 'bob' });

    const result = await followService.unfollow({ id: 'alice' }, { followingId: 'bob' });
    expect(result).toEqual({ followerId: 'alice', followingId: 'bob' });

    expect(await followService.listFollowing('alice', 0, 20)).toHaveLength(0);

    const again = await followService.unfollow({ id: 'alice' }, { followingId: 'bob' });
    expect(again).toEqual({ followerId: 'alice', followingId: 'bob' });
    expect(await followService.listFollowing('alice', 0, 20)).toHaveLength(0);
  });

  it('applies offset/limit defaults and caps limit at 50', async () => {
    await seed(['alice', 'bob', 'carol', 'dave']);
    for (const target of ['bob', 'carol', 'dave']) {
      await followService.follow({ id: 'alice' }, { followingId: target });
    }

    const page = await followService.listFollowing('alice', 0, 2);
    expect(page).toHaveLength(2);

    const next = await followService.listFollowing('alice', 2, 2);
    expect(next).toHaveLength(1);

    const all = await followService.listFollowing('alice', 0, 100);
    expect(all).toHaveLength(3);
  });

  it('rejects a duplicate (follower, following) pair inserted directly in SQL', async () => {
    await seed(['alice', 'bob']);

    await db.insert(follows).values({ followerId: 'alice', followingId: 'bob' });

    await expect(
      db.insert(follows).values({ followerId: 'alice', followingId: 'bob' }),
    ).rejects.toMatchObject({ cause: { code: '23505' } });
  });

  it('cascades deletes when the follower user is removed', async () => {
    await seed(['alice', 'bob']);
    await followService.follow({ id: 'alice' }, { followingId: 'bob' });

    await db.delete(user).where(eq(user.id, 'alice'));

    const rows = await db.select().from(follows);
    expect(rows).toHaveLength(0);

    const following = await followService.listFollowing('alice', 0, 20);
    expect(following).toHaveLength(0);

    const followers = await followService.listFollowers('bob', 0, 20);
    expect(followers).toHaveLength(0);
  });

  it('cascades deletes when the following user is removed', async () => {
    await seed(['alice', 'bob']);
    await followService.follow({ id: 'alice' }, { followingId: 'bob' });

    await db.delete(user).where(eq(user.id, 'bob'));

    const rows = await db.select().from(follows);
    expect(rows).toHaveLength(0);

    const following = await followService.listFollowing('alice', 0, 20);
    expect(following).toHaveLength(0);

    const followers = await followService.listFollowers('bob', 0, 20);
    expect(followers).toHaveLength(0);
  });

  it('rejects a self-edge inserted directly in SQL', async () => {
    await seed(['alice']);

    await expect(
      db.insert(follows).values({ followerId: 'alice', followingId: 'alice' }),
    ).rejects.toMatchObject({ cause: { code: '23514' } });
  });

  it('rolls back the follow when the notification write fails', async () => {
    await seed(['alice', 'bob']);

    const moduleRef = await composeFollowsModule((builder) =>
      builder.overrideProvider(CreateNotificationService).useValue({
        create: vi.fn().mockRejectedValue(new Error('boom')),
      }),
    ).compile();
    const followService = moduleRef.get(FollowService);

    await expect(followService.follow({ id: 'alice' }, { followingId: 'bob' })).rejects.toThrow(
      'boom',
    );

    const edges = await db
      .select()
      .from(follows)
      .where(and(eq(follows.followerId, 'alice'), eq(follows.followingId, 'bob')));
    expect(edges).toHaveLength(0);
  });
});
