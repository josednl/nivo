import { describe, expect, it, vi } from 'vitest';
import { NotFoundError } from '#common/errors/index.js';
import { LikePostService } from './like-post.service.js';
import type { CreateNotificationService } from '#modules/notifications/index.js';
import type { GetPostService } from '#modules/posts/index.js';
import type { LikesRepository } from '../infrastructure/likes.repository.js';
import type { RealtimePublisher } from '#modules/realtime/index.js';

const now = new Date();
const existingRow = { userId: 'me', postId: 'p1', createdAt: now };
const notification = {
  id: 'n1',
  recipientId: 'alice',
  actorId: 'me',
  type: 'like',
  postId: 'p1',
  readAt: null,
  createdAt: now,
};

function buildRepository(overrides: Record<string, unknown> = {}) {
  const repository = {
    findByPair: vi.fn().mockResolvedValue(undefined),
    insert: vi.fn().mockResolvedValue(existingRow),
    deleteByPair: vi.fn().mockResolvedValue(undefined),
    countByPostId: vi.fn().mockResolvedValue(1),
    transaction: vi.fn(async (work: (tx: unknown) => Promise<unknown>) => work('tx')),
    ...overrides,
  } as unknown as LikesRepository;
  return repository;
}

function buildGetPost(overrides: Record<string, unknown> = {}) {
  const getPost = {
    get: vi.fn().mockResolvedValue({
      id: 'p1',
      authorId: 'alice',
      content: 'hi',
      createdAt: now,
      updatedAt: now,
    }),
    ...overrides,
  };
  return getPost as unknown as GetPostService;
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

describe('LikePostService', () => {
  it('likes a post, returns the count, notifies the post author and dispatches after commit', async () => {
    const repository = buildRepository();
    const getPost = buildGetPost();
    const notifications = buildNotifications();
    const realtime = buildRealtime();
    const service = new LikePostService(repository, getPost, notifications, realtime);

    const result = await service.like({ id: 'me' }, { postId: 'p1' });

    expect(result).toEqual({ postId: 'p1', likeCount: 1 });
    expect(repository.findByPair).toHaveBeenCalledWith('me', 'p1');
    expect(repository.insert).toHaveBeenCalledWith('me', 'p1', 'tx');
    expect(getPost.get).toHaveBeenCalledWith('p1', 'tx');
    expect(notifications.create).toHaveBeenCalledWith(
      { recipientId: 'alice', actorId: 'me', type: 'like', postId: 'p1' },
      'tx',
    );
    expect(repository.countByPostId).toHaveBeenCalledWith('p1', 'tx');
    expect(realtime.emitNotificationCreated).toHaveBeenCalledWith(notification);
    expect(realtime.emitPostLikeCountUpdated).toHaveBeenCalledWith({ postId: 'p1', likeCount: 1 });
  });

  it('is idempotent: an existing like is not inserted again nor notified nor dispatched', async () => {
    const repository = buildRepository({
      findByPair: vi.fn().mockResolvedValue(existingRow),
    });
    const getPost = buildGetPost();
    const notifications = buildNotifications();
    const realtime = buildRealtime();
    const service = new LikePostService(repository, getPost, notifications, realtime);

    const result = await service.like({ id: 'me' }, { postId: 'p1' });

    expect(result).toEqual({ postId: 'p1', likeCount: 1 });
    expect(repository.insert).not.toHaveBeenCalled();
    expect(getPost.get).not.toHaveBeenCalled();
    expect(notifications.create).not.toHaveBeenCalled();
    expect(repository.countByPostId).toHaveBeenCalledWith('p1');
    expect(realtime.emitNotificationCreated).not.toHaveBeenCalled();
    expect(realtime.emitPostLikeCountUpdated).not.toHaveBeenCalled();
  });

  it('is idempotent under concurrency: unique violation falls back to the count without notifying or dispatching', async () => {
    const repository = buildRepository({
      findByPair: vi.fn().mockResolvedValueOnce(undefined),
      insert: vi.fn().mockRejectedValue({ name: 'PostgresError', code: '23505' }),
    });
    const getPost = buildGetPost();
    const notifications = buildNotifications();
    const realtime = buildRealtime();
    const service = new LikePostService(repository, getPost, notifications, realtime);

    const result = await service.like({ id: 'me' }, { postId: 'p1' });

    expect(result).toEqual({ postId: 'p1', likeCount: 1 });
    expect(notifications.create).not.toHaveBeenCalled();
    expect(realtime.emitNotificationCreated).not.toHaveBeenCalled();
    expect(realtime.emitPostLikeCountUpdated).not.toHaveBeenCalled();
  });

  it('rejects liking a post that does not exist (foreign key violation)', async () => {
    const repository = buildRepository({
      findByPair: vi.fn().mockResolvedValue(undefined),
      insert: vi.fn().mockRejectedValue({ name: 'PostgresError', code: '23503' }),
    });
    const getPost = buildGetPost();
    const notifications = buildNotifications();
    const realtime = buildRealtime();
    const service = new LikePostService(repository, getPost, notifications, realtime);

    await expect(service.like({ id: 'me' }, { postId: 'missing' })).rejects.toBeInstanceOf(
      NotFoundError,
    );
    expect(repository.countByPostId).not.toHaveBeenCalled();
    expect(notifications.create).not.toHaveBeenCalled();
    expect(realtime.emitNotificationCreated).not.toHaveBeenCalled();
    expect(realtime.emitPostLikeCountUpdated).not.toHaveBeenCalled();
  });

  it('userId always comes from the viewer, never the input', async () => {
    const repository = buildRepository();
    const getPost = buildGetPost();
    const notifications = buildNotifications();
    const realtime = buildRealtime();
    const service = new LikePostService(repository, getPost, notifications, realtime);

    await service.like({ id: 'viewer' }, { postId: 'target' });

    expect(repository.findByPair).toHaveBeenCalledWith('viewer', 'target');
    expect(repository.insert).toHaveBeenCalledWith('viewer', 'target', 'tx');
    expect(notifications.create).toHaveBeenCalledWith(
      expect.objectContaining({ actorId: 'viewer', postId: 'target' }),
      'tx',
    );
    expect(realtime.emitNotificationCreated).toHaveBeenCalledWith(notification);
    expect(realtime.emitPostLikeCountUpdated).toHaveBeenCalledWith({
      postId: 'target',
      likeCount: 1,
    });
  });
});
