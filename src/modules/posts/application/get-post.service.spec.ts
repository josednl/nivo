import { describe, expect, it, vi } from 'vitest';
import { NotFoundError } from '#common/errors/index.js';
import { GetPostService } from './get-post.service.js';
import type { DbHandle } from '#common/database/index.js';
import type { PostsRepository } from '../infrastructure/posts.repository.js';

describe('GetPostService', () => {
  it('returns the post when it exists', async () => {
    const post = {
      id: 'p1',
      authorId: 'u1',
      content: 'hi',
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    const findById = vi.fn().mockResolvedValue(post);
    const repository = { findById } as unknown as PostsRepository;
    const service = new GetPostService(repository);

    const result = await service.get('p1');

    expect(result).toBe(post);
    expect(findById).toHaveBeenCalledWith('p1', undefined);
  });

  it('forwards the transaction handle to the repository', async () => {
    const post = {
      id: 'p1',
      authorId: 'u1',
      content: 'hi',
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    const tx = {} as DbHandle;
    const findById = vi.fn().mockResolvedValue(post);
    const repository = { findById } as unknown as PostsRepository;
    const service = new GetPostService(repository);

    await service.get('p1', tx);

    expect(findById).toHaveBeenCalledWith('p1', tx);
  });

  it('throws NotFoundError when the post does not exist', async () => {
    const findById = vi.fn().mockResolvedValue(undefined);
    const repository = { findById } as unknown as PostsRepository;
    const service = new GetPostService(repository);

    await expect(service.get('missing')).rejects.toBeInstanceOf(NotFoundError);
  });
});
