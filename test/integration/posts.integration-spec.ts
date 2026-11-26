import { composePostsModule } from '#modules/posts/compose.js';
import { db } from '#common/database/index.js';
import { user } from '#modules/auth/index.js';
import { CreatePostService, GetPostService } from '#modules/posts/index.js';
import { NotFoundError } from '#common/errors/index.js';
import { eq } from 'drizzle-orm';

describe('posts integration', () => {
  let createPost: CreatePostService;
  let getPost: GetPostService;

  beforeAll(async () => {
    const moduleRef = await composePostsModule().compile();
    createPost = moduleRef.get(CreatePostService);
    getPost = moduleRef.get(GetPostService);
  });

  beforeEach(async () => {
    await db.delete(user);
  });

  it('round-trips a created post', async () => {
    const viewer = { id: 'post-user-1', name: 'Ada' };
    await db.insert(user).values({ id: viewer.id, name: viewer.name, email: 'ada@example.com' });

    const post = await createPost.create(viewer, { content: 'hello' });

    expect(post.authorId).toBe(viewer.id);
    expect(post.content).toBe('hello');

    const fetched = await getPost.get(post.id);
    expect(fetched.content).toBe('hello');
    expect(fetched.authorId).toBe(viewer.id);
  });

  it('cascades post deletion when the author is deleted', async () => {
    const viewer = { id: 'post-user-1', name: 'Ada' };
    await db.insert(user).values({ id: viewer.id, name: viewer.name, email: 'ada@example.com' });

    const post = await createPost.create(viewer, { content: 'hello' });

    await db.delete(user).where(eq(user.id, viewer.id));

    await expect(getPost.get(post.id)).rejects.toBeInstanceOf(NotFoundError);
  });
});
