import { describe, expect, it, vi } from 'vitest';
import { FeedService } from './feed.service.js';
import type { PostsRepository } from '../infrastructure/posts.repository.js';
import type { FollowService } from '#modules/follows/index.js';

const postRow = (overrides: Record<string, unknown> = {}) => ({
  id: 'p1',
  authorId: 'u2',
  content: 'hello',
  createdAt: new Date(),
  updatedAt: new Date(),
  ...overrides,
});

describe('FeedService', () => {
  it('returns posts from followed authors only', async () => {
    const listFollowingIds = vi.fn().mockResolvedValue(['u2', 'u3']);
    const listFeed = vi.fn().mockResolvedValue([postRow()]);
    const follows = { listFollowingIds } as unknown as FollowService;
    const posts = { listFeed } as unknown as PostsRepository;
    const service = new FeedService(posts, follows);

    const result = await service.feed({ id: 'me' }, 0, 20);

    expect(result).toHaveLength(1);
    expect(listFollowingIds).toHaveBeenCalledWith('me');
    expect(listFeed).toHaveBeenCalledWith(['u2', 'u3'], 0, 20);
  });

  it('returns empty when the viewer follows nobody', async () => {
    const listFollowingIds = vi.fn().mockResolvedValue([]);
    const listFeed = vi.fn().mockResolvedValue([]);
    const follows = { listFollowingIds } as unknown as FollowService;
    const posts = { listFeed } as unknown as PostsRepository;
    const service = new FeedService(posts, follows);

    const result = await service.feed({ id: 'me' }, 0, 20);

    expect(result).toEqual([]);
    expect(listFeed).not.toHaveBeenCalled();
  });

  it('passes offset and limit through', async () => {
    const listFollowingIds = vi.fn().mockResolvedValue(['u2']);
    const listFeed = vi.fn().mockResolvedValue([]);
    const follows = { listFollowingIds } as unknown as FollowService;
    const posts = { listFeed } as unknown as PostsRepository;
    const service = new FeedService(posts, follows);

    await service.feed({ id: 'me' }, 2, 5);

    expect(listFeed).toHaveBeenCalledWith(['u2'], 2, 5);
  });
});
