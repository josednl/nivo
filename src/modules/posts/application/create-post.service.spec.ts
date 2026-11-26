import { describe, expect, it, vi } from 'vitest';
import { CreatePostService } from './create-post.service.js';
import type { PostsRepository } from '../infrastructure/posts.repository.js';

describe('CreatePostService', () => {
  it('creates a post owned by the viewer', async () => {
    const created = {
      id: 'post-1',
      authorId: 'u1',
      content: 'hello',
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    const insert = vi.fn().mockResolvedValue(created);
    const repository = { insert } as unknown as PostsRepository;
    const service = new CreatePostService(repository);

    const result = await service.create({ id: 'u1', name: 'Ada' }, { content: 'hello' });

    expect(result).toBe(created);
    expect(insert).toHaveBeenCalledWith(
      expect.objectContaining({ authorId: 'u1', content: 'hello' }),
    );
    expect(insert.mock.calls[0][0].id).toBeTruthy();
  });
});
