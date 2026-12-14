import { describe, expect, it, vi } from 'vitest';
import { NotFoundError } from '#common/errors/index.js';
import { MarkNotificationReadService } from './mark-notification-read.service.js';
import type { NotificationsRepository } from '../infrastructure/notifications.repository.js';

describe('MarkNotificationReadService', () => {
  const existing = {
    id: 'n1',
    recipientId: 'bob',
    actorId: 'alice',
    type: 'like',
    postId: 'p1',
    readAt: null,
    createdAt: new Date(),
  };

  const readAt = new Date();

  it('marks a notification as read and returns it', async () => {
    const findById = vi.fn().mockResolvedValue(existing);
    const markRead = vi.fn().mockResolvedValue({ ...existing, readAt });
    const repository = { findById, markRead } as unknown as NotificationsRepository;
    const service = new MarkNotificationReadService(repository);

    const result = await service.mark({ id: 'bob' }, 'n1');

    expect(markRead).toHaveBeenCalledWith('n1', expect.any(Date));
    expect(result.readAt).toBeDefined();
  });

  it('does not re-mark an already read notification', async () => {
    const alreadyRead = { ...existing, readAt };
    const findById = vi.fn().mockResolvedValue(alreadyRead);
    const markRead = vi.fn();
    const repository = { findById, markRead } as unknown as NotificationsRepository;
    const service = new MarkNotificationReadService(repository);

    const result = await service.mark({ id: 'bob' }, 'n1');

    expect(markRead).not.toHaveBeenCalled();
    expect(result).toBe(alreadyRead);
  });

  it('throws NotFoundError when the notification does not exist', async () => {
    const findById = vi.fn().mockResolvedValue(undefined);
    const repository = { findById } as unknown as NotificationsRepository;
    const service = new MarkNotificationReadService(repository);

    await expect(service.mark({ id: 'bob' }, 'missing')).rejects.toBeInstanceOf(NotFoundError);
  });

  it('throws NotFoundError when the viewer does not own the notification', async () => {
    const findById = vi.fn().mockResolvedValue(existing);
    const repository = { findById } as unknown as NotificationsRepository;
    const service = new MarkNotificationReadService(repository);

    await expect(service.mark({ id: 'carol' }, 'n1')).rejects.toBeInstanceOf(NotFoundError);
  });
});
