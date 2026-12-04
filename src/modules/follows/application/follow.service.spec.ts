import { describe, expect, it, vi } from 'vitest';
import type { FollowRow } from '../infrastructure/follows.repository.js';
import { FollowsRepository } from '../infrastructure/follows.repository.js';
import { FollowService } from './follow.service.js';
import { SelfFollowError } from '../domain/errors/self-follow.error.js';

const now = new Date();
const edge: FollowRow = { followerId: 'me', followingId: 'her', createdAt: now };

function buildRepository(overrides: Record<string, unknown> = {}) {
  const repository = {
    findByPair: vi.fn().mockResolvedValue(undefined),
    insert: vi.fn().mockResolvedValue(edge),
    deleteByPair: vi.fn().mockResolvedValue(undefined),
    listFollowers: vi.fn().mockResolvedValue([]),
    listFollowing: vi.fn().mockResolvedValue([]),
    ...overrides,
  } as unknown as FollowsRepository;
  return repository;
}

describe('FollowService', () => {
  it('follow creates and returns the edge', async () => {
    const repository = buildRepository();
    const service = new FollowService(repository);

    const result = await service.follow({ id: 'me' }, { followingId: 'her' });

    expect(result).toEqual(edge);
    expect(repository.findByPair).toHaveBeenCalledWith('me', 'her');
    expect(repository.insert).toHaveBeenCalledWith('me', 'her');
  });

  it('follow is idempotent: returns the existing edge without inserting again', async () => {
    const repository = buildRepository({
      findByPair: vi.fn().mockResolvedValue(edge),
    });
    const service = new FollowService(repository);

    const result = await service.follow({ id: 'me' }, { followingId: 'her' });

    expect(result).toEqual(edge);
    expect(repository.insert).not.toHaveBeenCalled();
  });

  it('follow is idempotent under concurrency: conflict returns the existing edge', async () => {
    const repository = buildRepository({
      findByPair: vi.fn().mockResolvedValueOnce(undefined).mockResolvedValueOnce(edge),
      insert: vi.fn().mockRejectedValue({ name: 'PostgresError', code: '23505' }),
    });
    const service = new FollowService(repository);

    const result = await service.follow({ id: 'me' }, { followingId: 'her' });

    expect(result).toEqual(edge);
  });

  it('unfollow deletes the edge and returns the pair even when absent', async () => {
    const repository = buildRepository();
    const service = new FollowService(repository);

    const result = await service.unfollow({ id: 'me' }, { followingId: 'her' });

    expect(result).toEqual({ followerId: 'me', followingId: 'her' });
    expect(repository.deleteByPair).toHaveBeenCalledWith('me', 'her');
  });

  it('follow rejects self-follow', async () => {
    const repository = buildRepository();
    const service = new FollowService(repository);

    await expect(service.follow({ id: 'me' }, { followingId: 'me' })).rejects.toThrow(
      SelfFollowError,
    );
    expect(repository.findByPair).not.toHaveBeenCalled();
    expect(repository.insert).not.toHaveBeenCalled();
  });

  it('followerId always comes from the viewer, never the input', async () => {
    const repository = buildRepository();
    const service = new FollowService(repository);

    await service.follow({ id: 'viewer' }, { followingId: 'target' });

    expect(repository.findByPair).toHaveBeenCalledWith('viewer', 'target');
    expect(repository.insert).toHaveBeenCalledWith('viewer', 'target');
  });
});
