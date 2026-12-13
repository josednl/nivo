import { describe, expect, it, vi } from 'vitest';
import { ForbiddenError, NotFoundError } from '#common/errors/index.js';
import { DeletePostService } from './delete-post.service.js';
import type { PostsRepository } from '../infrastructure/posts.repository.js';
import { DeletePostNotificationsService } from '#modules/notifications/index.js';

describe('DeletePostService', () => {
  const existing = {
    id: 'p1',
    authorId: 'u1',
    content: 'old',
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  function buildRepository(overrides: Record<string, unknown> = {}) {
    const repository = {
      findById: vi.fn().mockResolvedValue(undefined),
      delete: vi.fn().mockResolvedValue(undefined),
      transaction: vi.fn(async (work: (tx: unknown) => Promise<unknown>) => work('tx')),
      ...overrides,
    } as unknown as PostsRepository;
    return repository;
  }
  function buildNotifications(overrides: Record<string, unknown> = {}) {
    return {
      deleteByPost: vi.fn().mockResolvedValue(undefined),
      ...overrides,
    } as unknown as DeletePostNotificationsService;
  }

  it('throws NotFoundError when the post does not exist', async () => {
    const findById = vi.fn().mockResolvedValue(undefined);
    const repository = { findById, transaction: vi.fn() } as unknown as PostsRepository;
    const notifications = buildNotifications();
    const service = new DeletePostService(repository, notifications);

    await expect(service.delete({ id: 'u1', name: 'Ada' }, 'missing')).rejects.toBeInstanceOf(
      NotFoundError,
    );
    expect(repository.transaction).not.toHaveBeenCalled();
    expect(notifications.deleteByPost).not.toHaveBeenCalled();
  });

  it('throws ForbiddenError when the viewer is not the author', async () => {
    const findById = vi.fn().mockResolvedValue(existing);
    const repository = { findById, transaction: vi.fn() } as unknown as PostsRepository;
    const notifications = buildNotifications();
    const service = new DeletePostService(repository, notifications);

    await expect(service.delete({ id: 'u2', name: 'Bob' }, 'p1')).rejects.toBeInstanceOf(
      ForbiddenError,
    );
    expect(repository.transaction).not.toHaveBeenCalled();
    expect(notifications.deleteByPost).not.toHaveBeenCalled();
  });

  it('deletes the post and its notifications when the viewer is the author', async () => {
    const remove = vi.fn().mockResolvedValue(undefined);
    const repository = buildRepository({
      findById: vi.fn().mockResolvedValue(existing),
      delete: remove,
    });
    const notifications = buildNotifications();
    const service = new DeletePostService(repository, notifications);

    const result = await service.delete({ id: 'u1', name: 'Ada' }, 'p1');

    expect(repository.transaction).toHaveBeenCalled();
    expect(remove).toHaveBeenCalledWith('p1', 'tx');
    expect(notifications.deleteByPost).toHaveBeenCalledWith('p1', 'tx');
    expect(result).toBe('p1');
  });

  it('does not delete when the post does not exist', async () => {
    const findById = vi.fn().mockResolvedValue(undefined);
    const deleteByPost = vi.fn();
    const repository = { findById, transaction: vi.fn() } as unknown as PostsRepository;
    const notifications = { deleteByPost } as unknown as DeletePostNotificationsService;
    const service = new DeletePostService(repository, notifications);

    await expect(service.delete({ id: 'u1', name: 'Ada' }, 'missing')).rejects.toBeInstanceOf(
      NotFoundError,
    );
    expect(deleteByPost).not.toHaveBeenCalled();
  });

  it('does not delete when the viewer is not the author', async () => {
    const findById = vi.fn().mockResolvedValue(existing);
    const deleteByPost = vi.fn();
    const repository = { findById, transaction: vi.fn() } as unknown as PostsRepository;
    const notifications = { deleteByPost } as unknown as DeletePostNotificationsService;
    const service = new DeletePostService(repository, notifications);

    await expect(service.delete({ id: 'u2', name: 'Bob' }, 'p1')).rejects.toBeInstanceOf(
      ForbiddenError,
    );
    expect(deleteByPost).not.toHaveBeenCalled();
  });
});
