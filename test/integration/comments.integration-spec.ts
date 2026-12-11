import { eq } from 'drizzle-orm';
import { composeCommentsModule } from '#modules/comments/compose.js';
import { db } from '#common/database/index.js';
import { user } from '#modules/auth/index.js';
import { posts } from '#modules/posts/index.js';
import { comments } from '#modules/comments/infrastructure/comments.schema.js';
import {
  CreateCommentService,
  ListCommentsService,
  DeleteCommentService,
} from '#modules/comments/index.js';
import { NotFoundError } from '#common/errors/index.js';

describe('comments integration', () => {
  let createComment: CreateCommentService;
  let listComments: ListCommentsService;
  let deleteComment: DeleteCommentService;

  beforeAll(async () => {
    const moduleRef = await composeCommentsModule().compile();
    createComment = moduleRef.get(CreateCommentService);
    listComments = moduleRef.get(ListCommentsService);
    deleteComment = moduleRef.get(DeleteCommentService);
  });

  beforeEach(async () => {
    await db.delete(comments);
    await db.delete(user);
  });

  const seed = async () => {
    await db.insert(user).values({ id: 'alice', name: 'Alice', email: 'alice@example.com' });
    await db.insert(posts).values({ id: 'p1', authorId: 'alice', content: 'hello' });
  };

  it('creates a comment and persists it', async () => {
    await seed();

    const result = await createComment.create(
      { id: 'alice', name: 'Alice' },
      { postId: 'p1', content: 'nice' },
    );

    expect(result.postId).toBe('p1');
    expect(result.authorId).toBe('alice');
    expect(result.content).toBe('nice');

    const rows = await db.select().from(comments);
    expect(rows).toHaveLength(1);
    expect(rows[0].postId).toBe('p1');
    expect(rows[0].authorId).toBe('alice');
    expect(rows[0].content).toBe('nice');
  });

  it('lists comments oldest first, tie-break by id ascending', async () => {
    await seed();
    const base = new Date('2026-01-01T00:00:00.000Z');
    await db.insert(comments).values([
      { id: 'c2', postId: 'p1', authorId: 'alice', content: 'second', createdAt: base },
      { id: 'c1', postId: 'p1', authorId: 'alice', content: 'first', createdAt: base },
      {
        id: 'c3',
        postId: 'p1',
        authorId: 'alice',
        content: 'third',
        createdAt: new Date('2026-01-02T00:00:00.000Z'),
      },
    ]);

    const result = await listComments.list('p1', 0, 20);

    expect(result.map((row) => row.id)).toEqual(['c1', 'c2', 'c3']);
    expect(result.map((row) => row.content)).toEqual(['first', 'second', 'third']);
  });

  it('limits and offsets the comment list', async () => {
    await seed();
    const base = new Date('2026-01-01T00:00:00.000Z');
    await db.insert(comments).values([
      { id: 'c1', postId: 'p1', authorId: 'alice', content: 'one', createdAt: base },
      { id: 'c2', postId: 'p1', authorId: 'alice', content: 'two', createdAt: base },
      { id: 'c3', postId: 'p1', authorId: 'alice', content: 'three', createdAt: base },
    ]);

    const page = await listComments.list('p1', 1, 2);

    expect(page.map((row) => row.id)).toEqual(['c2', 'c3']);
  });

  it('cascades deletes when the post is removed', async () => {
    await seed();
    await createComment.create({ id: 'alice', name: 'Alice' }, { postId: 'p1', content: 'nice' });

    await db.delete(posts).where(eq(posts.id, 'p1'));

    const rows = await db.select().from(comments);
    expect(rows).toHaveLength(0);
  });

  it('cascades deletes when the user is removed', async () => {
    await seed();
    await createComment.create({ id: 'alice', name: 'Alice' }, { postId: 'p1', content: 'nice' });

    await db.delete(user).where(eq(user.id, 'alice'));

    const rows = await db.select().from(comments);
    expect(rows).toHaveLength(0);
  });

  it('rejects creating a comment on a nonexistent post', async () => {
    await seed();

    await expect(
      createComment.create({ id: 'alice', name: 'Alice' }, { postId: 'missing', content: 'nice' }),
    ).rejects.toBeInstanceOf(NotFoundError);
  });

  it('deletes the comment', async () => {
    await seed();
    await createComment.create({ id: 'alice', name: 'Alice' }, { postId: 'p1', content: 'nice' });

    const [{ id }] = await db.select({ id: comments.id }).from(comments);

    await deleteComment.delete({ id: 'alice' }, id);

    const rows = await db.select().from(comments);
    expect(rows).toHaveLength(0);
  });
});
