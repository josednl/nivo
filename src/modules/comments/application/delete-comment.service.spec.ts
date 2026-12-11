import { describe, expect, it, vi } from 'vitest';
import { ForbiddenError, NotFoundError } from '#common/errors/index.js';
import { DeleteCommentService } from './delete-comment.service.js';
import type { CommentsRepository } from '../infrastructure/comments.repository.js';

describe('DeleteCommentService', () => {
  const existing = {
    id: 'c1',
    postId: 'p1',
    authorId: 'u1',
    content: 'old',
    createdAt: new Date(),
  };

  it('throws NotFoundError when the comment does not exist', async () => {
    const findById = vi.fn().mockResolvedValue(undefined);
    const repository = { findById } as unknown as CommentsRepository;
    const service = new DeleteCommentService(repository);

    await expect(service.delete({ id: 'u2' }, 'missing')).rejects.toBeInstanceOf(NotFoundError);
  });

  it('throws ForbiddenError when the viewer is not the author', async () => {
    const findById = vi.fn().mockResolvedValue(existing);
    const repository = { findById } as unknown as CommentsRepository;
    const service = new DeleteCommentService(repository);

    await expect(service.delete({ id: 'u2' }, 'c1')).rejects.toBeInstanceOf(ForbiddenError);
  });

  it('deletes the comment when the viewer is the author', async () => {
    const findById = vi.fn().mockResolvedValue(existing);
    const remove = vi.fn().mockResolvedValue(undefined);
    const repository = { findById, delete: remove } as unknown as CommentsRepository;
    const service = new DeleteCommentService(repository);

    const result = await service.delete({ id: 'u1' }, 'c1');

    expect(remove).toHaveBeenCalledWith('c1');
    expect(result).toBe('c1');
  });

  it('does not delete when the comment does not exist', async () => {
    const findById = vi.fn().mockResolvedValue(undefined);
    const remove = vi.fn();
    const repository = { findById, delete: remove } as unknown as CommentsRepository;
    const service = new DeleteCommentService(repository);

    await expect(service.delete({ id: 'u1' }, 'missing')).rejects.toBeInstanceOf(NotFoundError);
    expect(remove).not.toHaveBeenCalled();
  });

  it('does not delete when the viewer is not the author', async () => {
    const findById = vi.fn().mockResolvedValue(existing);
    const remove = vi.fn();
    const repository = { findById, delete: remove } as unknown as CommentsRepository;
    const service = new DeleteCommentService(repository);

    await expect(service.delete({ id: 'u2' }, 'c1')).rejects.toBeInstanceOf(ForbiddenError);
    expect(remove).not.toHaveBeenCalled();
  });
});
