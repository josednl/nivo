import { describe, expect, it, vi } from 'vitest';
import { NotFoundError } from '#common/errors/index.js';
import { LikePostService } from './like-post.service.js';
import type { LikesRepository } from '../infrastructure/likes.repository.js';

describe('LikePostService', () => {
  const now = new Date();
  const existingRow = { userId: 'me', postId: 'p1', createdAt: now };

  function buildRepository(overrides: Record<string, unknown> = {}) {
    const repository = {
      findByPair: vi.fn().mockResolvedValue(undefined),
      insert: vi.fn().mockResolvedValue(existingRow),
      deleteByPair: vi.fn().mockResolvedValue(undefined),
      countByPostId: vi.fn().mockResolvedValue(1),
      ...overrides,
    } as unknown as LikesRepository;
    return repository;
  }

  it('likes a post and returns the count', async () => {
    const repository = buildRepository();
    const service = new LikePostService(repository);

    const result = await service.like({ id: 'me' }, { postId: 'p1' });

    expect(result).toEqual({ postId: 'p1', likeCount: 1 });
    expect(repository.findByPair).toHaveBeenCalledWith('me', 'p1');
    expect(repository.insert).toHaveBeenCalledWith('me', 'p1');
    expect(repository.countByPostId).toHaveBeenCalledWith('p1');
  });

  it('is idempotent: an existing like is not inserted again', async () => {
    const repository = buildRepository({
      findByPair: vi.fn().mockResolvedValue(existingRow),
    });
    const service = new LikePostService(repository);

    const result = await service.like({ id: 'me' }, { postId: 'p1' });

    expect(result).toEqual({ postId: 'p1', likeCount: 1 });
    expect(repository.insert).not.toHaveBeenCalled();
  });

  it('is idempotent under concurrency: unique violation falls back to the count', async () => {
    const repository = buildRepository({
      findByPair: vi.fn().mockResolvedValueOnce(undefined),
      insert: vi.fn().mockRejectedValue({ name: 'PostgresError', code: '23505' }),
    });
    const service = new LikePostService(repository);

    const result = await service.like({ id: 'me' }, { postId: 'p1' });

    expect(result).toEqual({ postId: 'p1', likeCount: 1 });
  });

  it('rejects liking a post that does not exist (foreign key violation)', async () => {
    const repository = buildRepository({
      findByPair: vi.fn().mockResolvedValue(undefined),
      insert: vi.fn().mockRejectedValue({ name: 'PostgresError', code: '23503' }),
    });
    const service = new LikePostService(repository);

    await expect(service.like({ id: 'me' }, { postId: 'missing' })).rejects.toBeInstanceOf(
      NotFoundError,
    );
    expect(repository.countByPostId).not.toHaveBeenCalled();
  });

  it('userId always comes from the viewer, never the input', async () => {
    const repository = buildRepository();
    const service = new LikePostService(repository);

    await service.like({ id: 'viewer' }, { postId: 'target' });

    expect(repository.findByPair).toHaveBeenCalledWith('viewer', 'target');
    expect(repository.insert).toHaveBeenCalledWith('viewer', 'target');
  });
});
