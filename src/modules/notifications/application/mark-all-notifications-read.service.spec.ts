import { describe, expect, it, vi } from 'vitest';
import { MarkAllNotificationsReadService } from './mark-all-notifications-read.service.js';
import type { NotificationsRepository } from '../infrastructure/notifications.repository.js';

describe('MarkAllNotificationsReadService', () => {
  it('marks all unread notifications for the viewer', async () => {
    const markAllRead = vi.fn().mockResolvedValue(2);
    const repository = { markAllRead } as unknown as NotificationsRepository;
    const service = new MarkAllNotificationsReadService(repository);

    const result = await service.markAll({ id: 'bob' });

    expect(markAllRead).toHaveBeenCalledWith('bob', expect.any(Date));
    expect(result).toBe(2);
  });

  it('returns zero when there is nothing to mark', async () => {
    const markAllRead = vi.fn().mockResolvedValue(0);
    const repository = { markAllRead } as unknown as NotificationsRepository;
    const service = new MarkAllNotificationsReadService(repository);

    const result = await service.markAll({ id: 'bob' });

    expect(result).toBe(0);
  });
});
