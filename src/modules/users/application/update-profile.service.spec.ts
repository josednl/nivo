import { describe, expect, it, vi } from 'vitest';
import { ConflictError } from '#common/errors/index.js';
import { UpdateProfileService } from './update-profile.service.js';
import type { ProfilesRepository } from '../infrastructure/profiles.repository.js';

describe('UpdateProfileService', () => {
  it('inserts a profile when none exists', async () => {
    const inserted = {
      userId: 'u1',
      handle: 'ada',
      displayName: 'Ada',
      bio: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    const findByUserId = vi.fn().mockResolvedValue(undefined);
    const findByHandle = vi.fn().mockResolvedValue(undefined);
    const insert = vi.fn().mockResolvedValue(inserted);
    const update = vi.fn();
    const repository = {
      findByUserId,
      findByHandle,
      insert,
      update,
    } as unknown as ProfilesRepository;
    const service = new UpdateProfileService(repository);

    const result = await service.update({ id: 'u1', name: 'Ada' }, { handle: 'ada' });

    expect(result).toBe(inserted);
    expect(insert).toHaveBeenCalledWith({
      userId: 'u1',
      displayName: 'Ada',
      handle: 'ada',
      bio: null,
    });
  });

  it('updates an existing profile', async () => {
    const existing = {
      userId: 'u1',
      handle: 'ada',
      displayName: 'Ada',
      bio: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    const updated = { ...existing, bio: 'hi' };
    const findByUserId = vi.fn().mockResolvedValue(existing);
    const findByHandle = vi.fn().mockResolvedValue(existing);
    const insert = vi.fn();
    const update = vi.fn().mockResolvedValue(updated);
    const repository = {
      findByUserId,
      findByHandle,
      insert,
      update,
    } as unknown as ProfilesRepository;
    const service = new UpdateProfileService(repository);

    const result = await service.update({ id: 'u1', name: 'Ada' }, { bio: 'hi' });

    expect(result).toBe(updated);
    expect(update).toHaveBeenCalledWith('u1', { bio: 'hi' });
  });

  it('throws ConflictError when the handle is taken by another user', async () => {
    const existing = {
      userId: 'u1',
      handle: 'old',
      displayName: 'Ada',
      bio: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    const taken = {
      userId: 'u2',
      handle: 'ada',
      displayName: 'Bob',
      bio: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    const findByUserId = vi.fn().mockResolvedValue(existing);
    const findByHandle = vi.fn().mockResolvedValue(taken);
    const insert = vi.fn();
    const update = vi.fn();
    const repository = {
      findByUserId,
      findByHandle,
      insert,
      update,
    } as unknown as ProfilesRepository;
    const service = new UpdateProfileService(repository);

    await expect(
      service.update({ id: 'u1', name: 'Ada' }, { handle: 'ada' }),
    ).rejects.toBeInstanceOf(ConflictError);
  });

  it('always targets the viewer, ignoring any client-supplied id', async () => {
    const existing = {
      userId: 'u1',
      handle: null,
      displayName: 'Ada',
      bio: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    const findByUserId = vi.fn().mockResolvedValue(existing);
    const findByHandle = vi.fn();
    const insert = vi.fn();
    const update = vi.fn().mockResolvedValue(existing);
    const repository = {
      findByUserId,
      findByHandle,
      insert,
      update,
    } as unknown as ProfilesRepository;
    const service = new UpdateProfileService(repository);

    await service.update({ id: 'u1', name: 'Ada' }, { displayName: 'Ada2' });

    expect(findByUserId).toHaveBeenCalledWith('u1');
    expect(update).toHaveBeenCalledWith('u1', { displayName: 'Ada2' });
  });

  it('allows keeping the handle when it already belongs to the viewer', async () => {
    const existing = {
      userId: 'u1',
      handle: 'ada',
      displayName: 'Ada',
      bio: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    const findByUserId = vi.fn().mockResolvedValue(existing);
    const findByHandle = vi.fn().mockResolvedValue(existing);
    const insert = vi.fn();
    const update = vi.fn().mockResolvedValue({ ...existing, bio: 'hi' });
    const repository = {
      findByUserId,
      findByHandle,
      insert,
      update,
    } as unknown as ProfilesRepository;
    const service = new UpdateProfileService(repository);

    const result = await service.update({ id: 'u1', name: 'Ada' }, { handle: 'ada', bio: 'hi' });

    expect(result.bio).toBe('hi');
    expect(update).toHaveBeenCalledWith('u1', { handle: 'ada', bio: 'hi' });
  });

  it('returns the existing profile unchanged when the patch is empty', async () => {
    const existing = {
      userId: 'u1',
      handle: 'ada',
      displayName: 'Ada',
      bio: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    const findByUserId = vi.fn().mockResolvedValue(existing);
    const findByHandle = vi.fn();
    const insert = vi.fn();
    const update = vi.fn();
    const repository = {
      findByUserId,
      findByHandle,
      insert,
      update,
    } as unknown as ProfilesRepository;
    const service = new UpdateProfileService(repository);

    const result = await service.update({ id: 'u1', name: 'Ada' }, {});

    expect(result).toBe(existing);
    expect(update).not.toHaveBeenCalled();
  });
});
