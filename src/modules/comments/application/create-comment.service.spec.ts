import { describe, expect, it, vi } from 'vitest';
import { NotFoundError } from '#common/errors/index.js';
import { CreateCommentService } from './create-comment.service.js';
import type { CreateNotificationService } from '#modules/notifications/index.js';
import type { GetPostService } from '#modules/posts/index.js';
import type { CommentsRepository } from '../infrastructure/comments.repository.js';
import type { RealtimePublisher } from '#modules/realtime/index.js';

const now = new Date();
const existingRow = { id: 'c1', postId: 'p1', authorId: 'me', content: 'hello', createdAt: now };
const notification = {
  id: 'n1',
  recipientId: 'alice',
  actorId: 'me',
  type: 'comment',
  postId: 'p1',
  readAt: null,
  createdAt: now,
};

function buildRepository(overrides: Record<string, unknown> = {}) {
  const repository = {
    insert: vi.fn().mockResolvedValue(existingRow),
    transaction: vi.fn(async (work: (tx: unknown) => Promise<unknown>) => work('tx')),
    ...overrides,
  } as unknown as CommentsRepository;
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

describe('CreateCommentService', () => {
  it('creates a comment using the viewer id as authorId, notifies the post author and dispatches after commit', async () => {
    const repository = buildRepository();
    const getPost = buildGetPost();
    const notifications = buildNotifications();
    const realtime = buildRealtime();
    const service = new CreateCommentService(repository, getPost, notifications, realtime);

    const result = await service.create(
      { id: 'viewer', name: 'Ada' },
      { postId: 'p1', content: 'hello' },
    );

    expect(result).toEqual(existingRow);
    expect(repository.insert).toHaveBeenCalledWith(
      { id: expect.any(String), postId: 'p1', authorId: 'viewer', content: 'hello' },
      'tx',
    );
    expect(getPost.get).toHaveBeenCalledWith('p1', 'tx');
    expect(notifications.create).toHaveBeenCalledWith(
      { recipientId: 'alice', actorId: 'viewer', type: 'comment', postId: 'p1' },
      'tx',
    );
    expect(realtime.emitNotificationCreated).toHaveBeenCalledWith(notification);
    expect(realtime.emitPostLikeCountUpdated).not.toHaveBeenCalled();
  });

  it('throws NotFoundError on a foreign key violation (missing post)', async () => {
    const repository = buildRepository({
      insert: vi.fn().mockRejectedValue({ name: 'PostgresError', code: '23503' }),
    });
    const getPost = buildGetPost();
    const notifications = buildNotifications();
    const realtime = buildRealtime();
    const service = new CreateCommentService(repository, getPost, notifications, realtime);

    await expect(
      service.create({ id: 'viewer', name: 'Ada' }, { postId: 'missing', content: 'hello' }),
    ).rejects.toBeInstanceOf(NotFoundError);
    expect(notifications.create).not.toHaveBeenCalled();
    expect(realtime.emitNotificationCreated).not.toHaveBeenCalled();
  });

  it('re-throws non-foreign-key errors', async () => {
    const error = new Error('db down');
    const repository = buildRepository({ insert: vi.fn().mockRejectedValue(error) });
    const getPost = buildGetPost();
    const notifications = buildNotifications();
    const realtime = buildRealtime();
    const service = new CreateCommentService(repository, getPost, notifications, realtime);

    await expect(
      service.create({ id: 'viewer', name: 'Ada' }, { postId: 'p1', content: 'hello' }),
    ).rejects.toBe(error);
    expect(notifications.create).not.toHaveBeenCalled();
    expect(realtime.emitNotificationCreated).not.toHaveBeenCalled();
  });
});
