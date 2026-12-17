import { describe, expect, it, vi } from 'vitest';
import type { FollowRow } from '../infrastructure/follows.repository.js';
import { FollowsRepository } from '../infrastructure/follows.repository.js';
import { FollowService } from './follow.service.js';
import { SelfFollowError } from '../domain/errors/self-follow.error.js';
import type { CreateNotificationService } from '#modules/notifications/index.js';
import type { RealtimePublisher } from '#modules/realtime/index.js';

const now = new Date();
const edge: FollowRow = { followerId: 'me', followingId: 'her', createdAt: now };
const notification = {
  id: 'n1',
  recipientId: 'her',
  actorId: 'me',
  type: 'follow',
  postId: null,
  readAt: null,
  createdAt: now,
};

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
    create: vi.fn().mockResolvedValue(notification),
    ...overrides,
  } as unknown as CreateNotificationService;
}

function buildRealtime(overrides: Record<string, unknown> = {}) {
  return {
    emitNotificationCreated: vi.fn(),
    emitPostLikeCountUpdated: vi.fn(),
    ...overrides,
  } as unknown as RealtimePublisher;
}

describe('FollowService', () => {
  it('follow creates and returns the edge, notifies and dispatches after commit', async () => {
    const repository = buildRepository();
    const notifications = buildNotifications();
    const realtime = buildRealtime();
    const service = new FollowService(repository, notifications, realtime);

    const result = await service.follow({ id: 'me' }, { followingId: 'her' });

    expect(result).toEqual(edge);
    expect(repository.findByPair).toHaveBeenCalledWith('me', 'her');
    expect(repository.insert).toHaveBeenCalledWith('me', 'her', 'tx');
    expect(notifications.create).toHaveBeenCalledWith(
      { recipientId: 'her', actorId: 'me', type: 'follow' },
      'tx',
    );
    expect(realtime.emitNotificationCreated).toHaveBeenCalledWith(notification);
    expect(realtime.emitPostLikeCountUpdated).not.toHaveBeenCalled();
  });

  it('follow is idempotent: returns the existing edge without inserting, notifying or dispatching', async () => {
    const repository = buildRepository({
      findByPair: vi.fn().mockResolvedValue(edge),
    });
    const notifications = buildNotifications();
    const realtime = buildRealtime();
    const service = new FollowService(repository, notifications, realtime);

    const result = await service.follow({ id: 'me' }, { followingId: 'her' });

    expect(result).toEqual(edge);
    expect(repository.insert).not.toHaveBeenCalled();
    expect(notifications.create).not.toHaveBeenCalled();
    expect(realtime.emitNotificationCreated).not.toHaveBeenCalled();
  });

  it('follow is idempotent under concurrency: conflict returns the existing edge without dispatching', async () => {
    const repository = buildRepository({
      findByPair: vi.fn().mockResolvedValueOnce(undefined).mockResolvedValueOnce(edge),
      insert: vi.fn().mockRejectedValue({ name: 'PostgresError', code: '23505' }),
    });
    const notifications = buildNotifications();
    const realtime = buildRealtime();
    const service = new FollowService(repository, notifications, realtime);

    const result = await service.follow({ id: 'me' }, { followingId: 'her' });

    expect(result).toEqual(edge);
    expect(notifications.create).not.toHaveBeenCalled();
    expect(realtime.emitNotificationCreated).not.toHaveBeenCalled();
  });

  it('unfollow deletes the edge and returns the pair even when absent, without dispatching', async () => {
    const repository = buildRepository();
    const notifications = buildNotifications();
    const realtime = buildRealtime();
    const service = new FollowService(repository, notifications, realtime);

    const result = await service.unfollow({ id: 'me' }, { followingId: 'her' });

    expect(result).toEqual({ followerId: 'me', followingId: 'her' });
    expect(repository.deleteByPair).toHaveBeenCalledWith('me', 'her');
    expect(notifications.create).not.toHaveBeenCalled();
    expect(realtime.emitNotificationCreated).not.toHaveBeenCalled();
  });

  it('follow rejects self-follow', async () => {
    const repository = buildRepository();
    const notifications = buildNotifications();
    const realtime = buildRealtime();
    const service = new FollowService(repository, notifications, realtime);

    await expect(service.follow({ id: 'me' }, { followingId: 'me' })).rejects.toThrow(
      SelfFollowError,
    );
    expect(repository.findByPair).not.toHaveBeenCalled();
    expect(repository.insert).not.toHaveBeenCalled();
    expect(notifications.create).not.toHaveBeenCalled();
    expect(realtime.emitNotificationCreated).not.toHaveBeenCalled();
  });

  it('followerId always comes from the viewer, never the input', async () => {
    const repository = buildRepository();
    const notifications = buildNotifications();
    const realtime = buildRealtime();
    const service = new FollowService(repository, notifications, realtime);

    await service.follow({ id: 'viewer' }, { followingId: 'target' });

    expect(repository.findByPair).toHaveBeenCalledWith('viewer', 'target');
    expect(repository.insert).toHaveBeenCalledWith('viewer', 'target', 'tx');
    expect(notifications.create).toHaveBeenCalledWith(
      expect.objectContaining({ actorId: 'viewer' }),
      'tx',
    );
    expect(realtime.emitNotificationCreated).toHaveBeenCalledWith(notification);
  });
});
