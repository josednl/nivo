import { describe, expect, it, vi } from 'vitest';
import { ListNotificationsService } from './list-notifications.service.js';
import type { NotificationsRepository } from '../infrastructure/notifications.repository.js';

describe('ListNotificationsService', () => {
  const row = {
    id: 'n1',
    recipientId: 'bob',
    actorId: 'alice',
    type: 'like',
    postId: 'p1',
    readAt: null,
    createdAt: new Date(),
  };

  it('lists only the viewer notifications', async () => {
    const listByRecipient = vi.fn().mockResolvedValue([row]);
    const repository = { listByRecipient } as unknown as NotificationsRepository;
    const service = new ListNotificationsService(repository);

    const result = await service.list({ id: 'bob' }, 0, 20);

    expect(listByRecipient).toHaveBeenCalledWith('bob', 0, 20);
    expect(result).toEqual([row]);
  });
});
