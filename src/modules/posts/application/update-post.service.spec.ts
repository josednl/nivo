import { describe, expect, it, vi } from 'vitest';
import { ForbiddenError, NotFoundError } from '#common/errors/index.js';
import { UpdatePostService } from './update-post.service.js';
import type { PostsRepository } from '../infrastructure/posts.repository.js';

describe('UpdatePostService', () => {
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
    const service = new UpdatePostService(repository);

    await expect(
      service.update({ id: 'u1', name: 'Ada' }, 'missing', { content: 'new' }),
    ).rejects.toBeInstanceOf(NotFoundError);
  });

  it('throws ForbiddenError when the viewer is not the author', async () => {
    const findById = vi.fn().mockResolvedValue(existing);
    const repository = { findById } as unknown as PostsRepository;
    const service = new UpdatePostService(repository);

    await expect(
      service.update({ id: 'u2', name: 'Bob' }, 'p1', { content: 'new' }),
    ).rejects.toBeInstanceOf(ForbiddenError);
  });

  it('updates the content when the viewer is the author', async () => {
    const updated = { ...existing, content: 'new' };
    const findById = vi.fn().mockResolvedValue(existing);
    const update = vi.fn().mockResolvedValue(updated);
    const repository = { findById, update } as unknown as PostsRepository;
    const service = new UpdatePostService(repository);

    const result = await service.update({ id: 'u1', name: 'Ada' }, 'p1', { content: 'new' });

    expect(result).toBe(updated);
    expect(update).toHaveBeenCalledWith('p1', { content: 'new' });
  });

  it('does not call repository.update when the post does not exist', async () => {
    const findById = vi.fn().mockResolvedValue(undefined);
    const update = vi.fn();
    const repository = { findById, update } as unknown as PostsRepository;
    const service = new UpdatePostService(repository);

    await expect(
      service.update({ id: 'u1', name: 'Ada' }, 'missing', { content: 'new' }),
    ).rejects.toBeInstanceOf(NotFoundError);
    expect(update).not.toHaveBeenCalled();
  });

  it('does not call repository.update when the viewer is not the author', async () => {
    const findById = vi.fn().mockResolvedValue(existing);
    const update = vi.fn();
    const repository = { findById, update } as unknown as PostsRepository;
    const service = new UpdatePostService(repository);

    await expect(
      service.update({ id: 'u2', name: 'Bob' }, 'p1', { content: 'new' }),
    ).rejects.toBeInstanceOf(ForbiddenError);
    expect(update).not.toHaveBeenCalled();
  });

  it('throws NotFoundError when the update lands no row', async () => {
    const findById = vi.fn().mockResolvedValue(existing);
    const update = vi.fn().mockResolvedValue(undefined);
    const repository = { findById, update } as unknown as PostsRepository;
    const service = new UpdatePostService(repository);

    await expect(
      service.update({ id: 'u1', name: 'Ada' }, 'p1', { content: 'new' }),
    ).rejects.toBeInstanceOf(NotFoundError);
  });
  it('returns the existing post when the patch is empty', async () => {
    const findById = vi.fn().mockResolvedValue(existing);
    const update = vi.fn();
    const repository = { findById, update } as unknown as PostsRepository;
    const service = new UpdatePostService(repository);

    const result = await service.update({ id: 'u1', name: 'Ada' }, 'p1', {});

    expect(result).toBe(existing);
    expect(update).not.toHaveBeenCalled();
  });
});
