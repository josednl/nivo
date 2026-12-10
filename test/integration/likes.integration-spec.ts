import { composeLikesModule } from '#modules/likes/compose.js';
import { db } from '#common/database/index.js';
import { eq } from 'drizzle-orm';
import { user } from '#modules/auth/index.js';
import { posts } from '#modules/posts/index.js';
import { likes } from '#modules/likes/infrastructure/likes.schema.js';
import { LikePostService, UnlikePostService } from '#modules/likes/index.js';
import { NotFoundError } from '#common/errors/index.js';

describe('likes integration', () => {
  let likePost: LikePostService;
  let unlikePost: UnlikePostService;

  beforeAll(async () => {
    const moduleRef = await composeLikesModule().compile();
    likePost = moduleRef.get(LikePostService);
    unlikePost = moduleRef.get(UnlikePostService);
  });

  beforeEach(async () => {
    await db.delete(user);
  });

  const seed = async (users: string[], postsRows: { id: string; authorId: string }[]) => {
    for (const id of users) {
      await db.insert(user).values({ id, name: id, email: `${id}@example.com` });
    }
    for (const p of postsRows) {
      await db.insert(posts).values({ id: p.id, authorId: p.authorId, content: 'c' });
    }
  };

  it('likes a post and returns the count', async () => {
    await seed(['alice'], [{ id: 'p1', authorId: 'alice' }]);

    const result = await likePost.like({ id: 'alice' }, { postId: 'p1' });
    expect(result).toEqual({ postId: 'p1', likeCount: 1 });

    const rows = await db.select().from(likes);
    expect(rows).toHaveLength(1);
    expect(rows[0].userId).toBe('alice');
    expect(rows[0].postId).toBe('p1');
  });

  it('is idempotent: liking twice returns the same count and keeps one row', async () => {
    await seed(['alice'], [{ id: 'p1', authorId: 'alice' }]);

    await likePost.like({ id: 'alice' }, { postId: 'p1' });
    const second = await likePost.like({ id: 'alice' }, { postId: 'p1' });
    expect(second.likeCount).toBe(1);

    const rows = await db.select().from(likes);
    expect(rows).toHaveLength(1);
  });

  it('unlikes and is idempotent when absent', async () => {
    await seed(['alice'], [{ id: 'p1', authorId: 'alice' }]);
    await likePost.like({ id: 'alice' }, { postId: 'p1' });

    const result = await unlikePost.unlike({ id: 'alice' }, { postId: 'p1' });
    expect(result.likeCount).toBe(0);

    const rows = await db.select().from(likes);
    expect(rows).toHaveLength(0);

    const again = await unlikePost.unlike({ id: 'alice' }, { postId: 'p1' });
    expect(again.likeCount).toBe(0);
    expect(await db.select().from(likes)).toHaveLength(0);
  });

  it('enforces a unique (user, post) pair', async () => {
    await seed(['alice'], [{ id: 'p1', authorId: 'alice' }]);
    await db.insert(likes).values({ userId: 'alice', postId: 'p1' });

    await expect(db.insert(likes).values({ userId: 'alice', postId: 'p1' })).rejects.toMatchObject({
      cause: { code: '23505' },
    });
  });

  it('cascades deletes when the post is removed', async () => {
    await seed(['alice'], [{ id: 'p1', authorId: 'alice' }]);
    await likePost.like({ id: 'alice' }, { postId: 'p1' });

    await db.delete(posts).where(eq(posts.id, 'p1'));

    const rows = await db.select().from(likes);
    expect(rows).toHaveLength(0);
  });

  it('cascades deletes when the user is removed', async () => {
    await seed(['alice'], [{ id: 'p1', authorId: 'alice' }]);
    await likePost.like({ id: 'alice' }, { postId: 'p1' });

    await db.delete(user).where(eq(user.id, 'alice'));

    const rows = await db.select().from(likes);
    expect(rows).toHaveLength(0);
  });

  it('rejects liking a nonexistent post', async () => {
    await seed(['alice'], []);

    await expect(likePost.like({ id: 'alice' }, { postId: 'missing' })).rejects.toBeInstanceOf(
      NotFoundError,
    );
  });
});
