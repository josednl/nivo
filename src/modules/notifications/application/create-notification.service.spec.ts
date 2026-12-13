import { describe, expect, it, vi } from 'vitest';
import { CreateNotificationService } from './create-notification.service.js';
import type { NotificationsRepository } from '../infrastructure/notifications.repository.js';

describe('CreateNotificationService', () => {
  function buildRepository(overrides: Record<string, unknown> = {}) {
    const repository = {
      insert: vi.fn().mockResolvedValue(undefined),
      ...overrides,
    } as unknown as NotificationsRepository;
    return repository;
  }

  it('creates the notification with the given fields', async () => {
    const repository = buildRepository();
    const service = new CreateNotificationService(repository);

    await service.create({ recipientId: 'bob', actorId: 'alice', type: 'follow' });

    expect(repository.insert).toHaveBeenCalledWith(
      {
        id: expect.any(String),
        recipientId: 'bob',
        actorId: 'alice',
        type: 'follow',
        postId: null,
      },
      undefined,
    );
  });

  it('creates a like notification with the post target', async () => {
    const repository = buildRepository();
    const service = new CreateNotificationService(repository);
    const tx = {} as Parameters<NotificationsRepository['insert']>[1];

    await service.create({ recipientId: 'bob', actorId: 'alice', type: 'like', postId: 'p1' }, tx);

    expect(repository.insert).toHaveBeenCalledWith(
      {
        id: expect.any(String),
        recipientId: 'bob',
        actorId: 'alice',
        type: 'like',
        postId: 'p1',
      },
      tx,
    );
  });

  it('never creates a notification addressed to the actor', async () => {
    const repository = buildRepository();
    const service = new CreateNotificationService(repository);

    const result = await service.create({
      recipientId: 'alice',
      actorId: 'alice',
      type: 'like',
      postId: 'p1',
    });

    expect(result).toBeUndefined();
    expect(repository.insert).not.toHaveBeenCalled();
  });
});
