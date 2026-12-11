import { describe, expect, it, vi } from 'vitest';
import { ListCommentsService } from './list-comments.service.js';
import type { CommentsRepository } from '../infrastructure/comments.repository.js';

describe('ListCommentsService', () => {
  const row = { id: 'c1', postId: 'p1', authorId: 'me', content: 'hello', createdAt: new Date() };

  it('passes postId, offset and limit through', async () => {
    const listByPostId = vi.fn().mockResolvedValue([row]);
    const repository = { listByPostId } as unknown as CommentsRepository;
    const service = new ListCommentsService(repository);

    const result = await service.list('p1', 2, 5);

    expect(result).toEqual([row]);
    expect(listByPostId).toHaveBeenCalledWith('p1', 2, 5);
  });

  it('returns an empty list when there are no comments', async () => {
    const listByPostId = vi.fn().mockResolvedValue([]);
    const repository = { listByPostId } as unknown as CommentsRepository;
    const service = new ListCommentsService(repository);

    const result = await service.list('p1', 0, 20);

    expect(result).toEqual([]);
  });
});
