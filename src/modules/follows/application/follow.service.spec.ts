import { describe, expect, it, vi } from 'vitest';
import type { FollowRow } from '../infrastructure/follows.repository.js';
import { FollowsRepository } from '../infrastructure/follows.repository.js';
import { FollowService } from './follow.service.js';
import { SelfFollowError } from '../domain/errors/self-follow.error.js';
import { CreateNotificationService } from '#modules/notifications/index.js';

const now = new Date();
const edge: FollowRow = { followerId: 'me', followingId: 'her', createdAt: now };

function buildRepository(overrides: Record<string, unknown> = {}) {
  const repository = {
    findByPair: vi.fn().mockResolvedValue(undefined),
    insert: vi.fn().mockResolvedValue(edge),
    deleteByPair: vi.fn().mockResolvedValue(undefined),
    listFollowers: vi.fn().mockResolvedValue([]),
    listFollowing: vi.fn().mockResolvedValue([]),
    transaction: vi.fn(async (work: (tx: unknown) => Promise<unknown>) => work('tx')),
    ...overrides,
  } as unknown as FollowsRepository;
  return repository;
}

function buildNotifications(overrides: Record<string, unknown> = {}) {
  return {
    create: vi.fn().mockResolvedValue(undefined),
    ...overrides,
  } as unknown as CreateNotificationService;
}

describe('FollowService', () => {
  it('follow creates and returns the edge and notifies the followed user', async () => {
    const repository = buildRepository();
    const notifications = buildNotifications();
    const service = new FollowService(repository, notifications);

    const result = await service.follow({ id: 'me' }, { followingId: 'her' });

    expect(result).toEqual(edge);
    expect(repository.findByPair).toHaveBeenCalledWith('me', 'her');
    expect(repository.insert).toHaveBeenCalledWith('me', 'her', 'tx');
    expect(notifications.create).toHaveBeenCalledWith(
      { recipientId: 'her', actorId: 'me', type: 'follow' },
      'tx',
    );
  });

  it('follow is idempotent: returns the existing edge without inserting or notifying again', async () => {
    const repository = buildRepository({
      findByPair: vi.fn().mockResolvedValue(edge),
    });
    const notifications = buildNotifications();
    const service = new FollowService(repository, notifications);

    const result = await service.follow({ id: 'me' }, { followingId: 'her' });

    expect(result).toEqual(edge);
    expect(repository.insert).not.toHaveBeenCalled();
    expect(notifications.create).not.toHaveBeenCalled();
  });

  it('follow is idempotent under concurrency: conflict returns the existing edge without notifying', async () => {
    const repository = buildRepository({
      findByPair: vi.fn().mockResolvedValueOnce(undefined).mockResolvedValueOnce(edge),
      insert: vi.fn().mockRejectedValue({ name: 'PostgresError', code: '23505' }),
    });
    const notifications = buildNotifications();
    const service = new FollowService(repository, notifications);

    const result = await service.follow({ id: 'me' }, { followingId: 'her' });

    expect(result).toEqual(edge);
    expect(notifications.create).not.toHaveBeenCalled();
  });

  it('unfollow deletes the edge and returns the pair even when absent', async () => {
    const repository = buildRepository();
    const notifications = buildNotifications();
    const service = new FollowService(repository, notifications);

    const result = await service.unfollow({ id: 'me' }, { followingId: 'her' });

    expect(result).toEqual({ followerId: 'me', followingId: 'her' });
    expect(repository.deleteByPair).toHaveBeenCalledWith('me', 'her');
    expect(notifications.create).not.toHaveBeenCalled();
  });

  it('follow rejects self-follow', async () => {
    const repository = buildRepository();
    const notifications = buildNotifications();
    const service = new FollowService(repository, notifications);

    await expect(service.follow({ id: 'me' }, { followingId: 'me' })).rejects.toThrow(
      SelfFollowError,
    );
    expect(repository.findByPair).not.toHaveBeenCalled();
    expect(repository.insert).not.toHaveBeenCalled();
    expect(notifications.create).not.toHaveBeenCalled();
  });

  it('followerId always comes from the viewer, never the input', async () => {
    const repository = buildRepository();
    const notifications = buildNotifications();
    const service = new FollowService(repository, notifications);

    await service.follow({ id: 'viewer' }, { followingId: 'target' });

    expect(repository.findByPair).toHaveBeenCalledWith('viewer', 'target');
    expect(repository.insert).toHaveBeenCalledWith('viewer', 'target', 'tx');
    expect(notifications.create).toHaveBeenCalledWith(
      { recipientId: 'target', actorId: 'viewer', type: 'follow' },
      'tx',
    );
  });
});
