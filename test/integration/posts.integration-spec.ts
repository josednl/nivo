import { composePostsModule } from '#modules/posts/compose.js';
import { db } from '#common/database/index.js';
import { user } from '#modules/auth/index.js';
import { CreatePostService, GetPostService } from '#modules/posts/index.js';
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

  it('cascades post deletion when the author is deleted', async () => {
    const viewer = { id: 'post-user-1', name: 'Ada' };
    await db.insert(user).values({ id: viewer.id, name: viewer.name, email: 'ada@example.com' });

    const post = await createPost.create(viewer, { content: 'hello' });

    await db.delete(user).where(eq(user.id, viewer.id));

    await expect(getPost.get(post.id)).rejects.toThrow();
  });
});
