import { describe, expect, it, vi } from 'vitest';
import type { LikesRepository } from '../infrastructure/likes.repository.js';
import { UnlikePostService } from './unlike-post.service.js';
import type { RealtimePublisher } from '#modules/realtime/index.js';

function buildRepository(overrides: Record<string, unknown> = {}) {
  const repository = {
    findByPair: vi.fn().mockResolvedValue(undefined),
    insert: vi.fn().mockResolvedValue({ userId: 'me', postId: 'p1', createdAt: new Date() }),
    deleteByPair: vi.fn().mockResolvedValue(undefined),
    countByPostId: vi.fn().mockResolvedValue(0),
    ...overrides,
  } as unknown as LikesRepository;
  return repository;
}

function buildRealtime(overrides: Record<string, unknown> = {}) {
  return {
    emitNotificationCreated: vi.fn(),
    emitPostLikeCountUpdated: vi.fn(),
    ...overrides,
  } as unknown as RealtimePublisher;
}

describe('UnlikePostService', () => {
  it('unlike deletes the like, returns the new count and dispatches like-count update', async () => {
    const repository = buildRepository();
    const realtime = buildRealtime();
    const service = new UnlikePostService(repository, realtime);

    const result = await service.unlike({ id: 'me' }, { postId: 'p1' });

    expect(result).toEqual({ postId: 'p1', likeCount: 0 });
    expect(repository.deleteByPair).toHaveBeenCalledWith('me', 'p1');
    expect(repository.countByPostId).toHaveBeenCalledWith('p1');
    expect(realtime.emitPostLikeCountUpdated).toHaveBeenCalledWith({ postId: 'p1', likeCount: 0 });
    expect(realtime.emitNotificationCreated).not.toHaveBeenCalled();
  });
});
