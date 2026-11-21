import { describe, expect, it, vi } from 'vitest';
import { NotFoundError } from '#common/errors/index.js';
import { GetProfileService } from './get-profile.service.js';
import type { ProfilesRepository } from '../infrastructure/profiles.repository.js';

describe('GetProfileService', () => {
  it('returns the profile for an existing handle', async () => {
    const row = {
      userId: 'u1',
      handle: 'ada',
      displayName: 'Ada',
      bio: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    const findByHandle = vi.fn().mockResolvedValue(row);
    const repository = { findByHandle } as unknown as ProfilesRepository;
    const service = new GetProfileService(repository);

    const result = await service.get('ada');

    expect(result).toBe(row);
    expect(findByHandle).toHaveBeenCalledWith('ada');
  });

  it('throws NotFoundError for a missing handle', async () => {
    const findByHandle = vi.fn().mockResolvedValue(undefined);
    const repository = { findByHandle } as unknown as ProfilesRepository;
    const service = new GetProfileService(repository);

    await expect(service.get('nobody')).rejects.toBeInstanceOf(NotFoundError);
  });
});
