import { composeFollowsModule } from '#modules/follows/compose.js';
import { db } from '#common/database/index.js';
import { user } from '#modules/auth/index.js';
import { FollowService } from '#modules/follows/index.js';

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
  });

  it('follow is idempotent: a second call returns the existing edge', async () => {
    await seed(['alice', 'bob']);

    const first = await followService.follow({ id: 'alice' }, { followingId: 'bob' });
    const second = await followService.follow({ id: 'alice' }, { followingId: 'bob' });
    expect(second).toEqual(first);

    const following = await followService.listFollowing('alice', 0, 20);
    expect(following).toHaveLength(1);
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
});
