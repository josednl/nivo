import { describe, expect, it, vi } from 'vitest';
import { CountUnreadNotificationsService } from './count-unread-notifications.service.js';
import type { NotificationsRepository } from '../infrastructure/notifications.repository.js';

describe('CountUnreadNotificationsService', () => {
  it('counts only unread notifications for the viewer', async () => {
    const countUnreadByRecipient = vi.fn().mockResolvedValue(3);
    const repository = { countUnreadByRecipient } as unknown as NotificationsRepository;
    const service = new CountUnreadNotificationsService(repository);

    const result = await service.count({ id: 'bob' });

    expect(countUnreadByRecipient).toHaveBeenCalledWith('bob');
    expect(result).toBe(3);
  });

  it('returns zero when there are no unread notifications', async () => {
    const countUnreadByRecipient = vi.fn().mockResolvedValue(0);
    const repository = { countUnreadByRecipient } as unknown as NotificationsRepository;
    const service = new CountUnreadNotificationsService(repository);

    const result = await service.count({ id: 'bob' });

    expect(result).toBe(0);
  });
});
