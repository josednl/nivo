import { describe, expect, it, vi } from 'vitest';
import { ForbiddenError, NotFoundError } from '#common/errors/index.js';
import { DeletePostService } from './delete-post.service.js';
import type { PostsRepository } from '../infrastructure/posts.repository.js';

describe('DeletePostService', () => {
  const existing = {
    id: 'p1',
    authorId: 'u1',
    content: 'old',
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  it('throws NotFoundError when the post does not exist', async () => {
    const findById = vi.fn().mockResolvedValue(undefined);
    const repository = { findById } as unknown as PostsRepository;
    const service = new DeletePostService(repository);

    await expect(service.delete({ id: 'u1', name: 'Ada' }, 'missing')).rejects.toBeInstanceOf(
      NotFoundError,
    );
  });

  it('throws ForbiddenError when the viewer is not the author', async () => {
    const findById = vi.fn().mockResolvedValue(existing);
    const repository = { findById } as unknown as PostsRepository;
    const service = new DeletePostService(repository);

    await expect(service.delete({ id: 'u2', name: 'Bob' }, 'p1')).rejects.toBeInstanceOf(
      ForbiddenError,
    );
  });

  it('deletes the post when the viewer is the author', async () => {
    const findById = vi.fn().mockResolvedValue(existing);
    const remove = vi.fn().mockResolvedValue(undefined);
    const repository = { findById, delete: remove } as unknown as PostsRepository;
    const service = new DeletePostService(repository);

    const result = await service.delete({ id: 'u1', name: 'Ada' }, 'p1');

    expect(remove).toHaveBeenCalledWith('p1');
    expect(result).toBe('p1');
  });

  it('does not delete when the post does not exist', async () => {
    const findById = vi.fn().mockResolvedValue(undefined);
    const remove = vi.fn();
    const repository = { findById, delete: remove } as unknown as PostsRepository;
    const service = new DeletePostService(repository);

    await expect(service.delete({ id: 'u1', name: 'Ada' }, 'missing')).rejects.toBeInstanceOf(
      NotFoundError,
    );
    expect(remove).not.toHaveBeenCalled();
  });

  it('does not delete when the viewer is not the author', async () => {
    const findById = vi.fn().mockResolvedValue(existing);
    const remove = vi.fn();
    const repository = { findById, delete: remove } as unknown as PostsRepository;
    const service = new DeletePostService(repository);

    await expect(service.delete({ id: 'u2', name: 'Bob' }, 'p1')).rejects.toBeInstanceOf(
      ForbiddenError,
    );
    expect(remove).not.toHaveBeenCalled();
  });
});
