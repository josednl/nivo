import { describe, expect, it, vi } from 'vitest';
import { UnlikePostService } from './unlike-post.service.js';
import type { LikesRepository } from '../infrastructure/likes.repository.js';

describe('UnlikePostService', () => {
  function buildRepository(overrides: Record<string, unknown> = {}) {
    const repository = {
      deleteByPair: vi.fn().mockResolvedValue(undefined),
      countByPostId: vi.fn().mockResolvedValue(0),
      ...overrides,
    } as unknown as LikesRepository;
    return repository;
  }

  it('unlikes a post and returns the count', async () => {
    const repository = buildRepository({
      countByPostId: vi.fn().mockResolvedValue(0),
    });
    const service = new UnlikePostService(repository);

    const result = await service.unlike({ id: 'me' }, { postId: 'p1' });

    expect(result).toEqual({ postId: 'p1', likeCount: 0 });
    expect(repository.deleteByPair).toHaveBeenCalledWith('me', 'p1');
    expect(repository.countByPostId).toHaveBeenCalledWith('p1');
  });

  it('is idempotent when the like does not exist', async () => {
    const repository = buildRepository();
    const service = new UnlikePostService(repository);

    const result = await service.unlike({ id: 'me' }, { postId: 'p1' });

    expect(result).toEqual({ postId: 'p1', likeCount: 0 });
    expect(repository.deleteByPair).toHaveBeenCalledWith('me', 'p1');
  });

  it('postId always comes from the input', async () => {
    const repository = buildRepository();
    const service = new UnlikePostService(repository);

    await service.unlike({ id: 'viewer' }, { postId: 'target' });

    expect(repository.deleteByPair).toHaveBeenCalledWith('viewer', 'target');
  });
});
