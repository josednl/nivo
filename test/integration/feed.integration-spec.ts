import { composePostsModule } from '#modules/posts/compose.js';
import { db } from '#common/database/index.js';
import { user } from '#modules/auth/index.js';
import { FollowService } from '#modules/follows/index.js';
import { posts } from '#modules/posts/infrastructure/posts.schema.js';
import { FeedService } from '#modules/posts/index.js';

describe('feed integration', () => {
  let feedService: FeedService;
  let followService: FollowService;

  beforeAll(async () => {
    const moduleRef = await composePostsModule().compile();
    feedService = moduleRef.get(FeedService);
    followService = moduleRef.get(FollowService);
  });

  beforeEach(async () => {
    await db.delete(user);
  });

  const seedUsers = async (ids: string[]) => {
    for (const id of ids) {
      await db.insert(user).values({ id, name: id, email: `${id}@example.com` });
    }
  };

  const createPost = async (id: string, authorId: string, createdAt: Date, content: string) => {
    await db.insert(posts).values({ id, authorId, content, createdAt, updatedAt: createdAt });
  };

  it('returns posts from followed authors in reverse chronological order', async () => {
    await seedUsers(['alice', 'bob', 'carol']);
    await followService.follow({ id: 'alice' }, { followingId: 'bob' });
    await followService.follow({ id: 'alice' }, { followingId: 'carol' });

    const t1 = new Date('2026-01-01T10:00:00Z');
    const t2 = new Date('2026-01-01T10:05:00Z');
    const t3 = new Date('2026-01-01T10:10:00Z');

    await createPost('p-old', 'bob', t1, 'old');
    await createPost('p-new', 'carol', t3, 'new');
    await createPost('p-mid', 'bob', t2, 'mid');
    await createPost('p-self', 'alice', t3, 'self');

    const feed = await feedService.feed({ id: 'alice' }, 0, 20);

    expect(feed).toHaveLength(3);
    expect(feed.map((post) => post.id)).toEqual(['p-new', 'p-mid', 'p-old']);
  });

  it('applies offset and limit', async () => {
    await seedUsers(['alice', 'bob']);
    await followService.follow({ id: 'alice' }, { followingId: 'bob' });

    const now = new Date('2026-01-01T10:00:00Z');
    for (let i = 0; i < 3; i++) {
      await createPost(`p${i}`, 'bob', new Date(now.getTime() + i * 60000), `c${i}`);
    }

    const page = await feedService.feed({ id: 'alice' }, 0, 2);
    expect(page).toHaveLength(2);
    expect(page.map((post) => post.id)).toEqual(['p2', 'p1']);

    const next = await feedService.feed({ id: 'alice' }, 2, 2);
    expect(next).toHaveLength(1);
    expect(next[0].id).toBe('p0');
  });

  it('returns empty when the viewer follows nobody', async () => {
    await seedUsers(['alice', 'bob']);
    await createPost('p1', 'bob', new Date('2026-01-01T10:00:00Z'), 'c');

    const feed = await feedService.feed({ id: 'alice' }, 0, 20);

    expect(feed).toHaveLength(0);
  });
});
