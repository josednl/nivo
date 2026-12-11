import { describe, expect, it, vi } from 'vitest';
import { NotFoundError } from '#common/errors/index.js';
import { CreateCommentService } from './create-comment.service.js';
import type { CommentsRepository } from '../infrastructure/comments.repository.js';

describe('CreateCommentService', () => {
  const now = new Date();
  const existingRow = { id: 'c1', postId: 'p1', authorId: 'me', content: 'hello', createdAt: now };

  function buildRepository(overrides: Record<string, unknown> = {}) {
    const repository = {
      insert: vi.fn().mockResolvedValue(existingRow),
      ...overrides,
    } as unknown as CommentsRepository;
    return repository;
  }

  it('creates a comment using the viewer id as authorId', async () => {
    const repository = buildRepository();
    const service = new CreateCommentService(repository);

    const result = await service.create(
      { id: 'viewer', name: 'Ada' },
      { postId: 'p1', content: 'hello' },
    );

    expect(result).toEqual(existingRow);
    expect(repository.insert).toHaveBeenCalledWith({
      id: expect.any(String),
      postId: 'p1',
      authorId: 'viewer',
      content: 'hello',
    });
  });

  it('throws NotFoundError on a foreign key violation (missing post)', async () => {
    const repository = buildRepository({
      insert: vi.fn().mockRejectedValue({ name: 'PostgresError', code: '23503' }),
    });
    const service = new CreateCommentService(repository);

    await expect(
      service.create({ id: 'viewer', name: 'Ada' }, { postId: 'missing', content: 'hello' }),
    ).rejects.toBeInstanceOf(NotFoundError);
  });

  it('re-throws non-foreign-key errors', async () => {
    const error = new Error('db down');
    const repository = buildRepository({ insert: vi.fn().mockRejectedValue(error) });
    const service = new CreateCommentService(repository);

    await expect(
      service.create({ id: 'viewer', name: 'Ada' }, { postId: 'p1', content: 'hello' }),
    ).rejects.toBe(error);
  });
});
