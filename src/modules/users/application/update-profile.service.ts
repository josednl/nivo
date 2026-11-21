import { Injectable } from '@nestjs/common';
import { ConflictError } from '#common/errors/index.js';
import { ProfilesRepository, type ProfilePatch } from '../infrastructure/profiles.repository.js';

export interface UpdateProfileInput {
  displayName?: string;
  handle?: string;
  bio?: string | null;
}

@Injectable()
export class UpdateProfileService {
  constructor(private readonly repository: ProfilesRepository) {}

  async update(viewer: { id: string; name: string }, input: UpdateProfileInput) {
    const existing = await this.repository.findByUserId(viewer.id);

    if (input.handle) {
      const taken = await this.repository.findByHandle(input.handle);
      if (taken && taken.userId !== viewer.id) {
        throw new ConflictError('Handle is already taken', { handle: input.handle });
      }
    }

    const patch: ProfilePatch = {};
    if (input.displayName !== undefined) patch.displayName = input.displayName;
    if (input.handle !== undefined) patch.handle = input.handle;
    if (input.bio !== undefined) patch.bio = input.bio;

    if (existing) {
      if (Object.keys(patch).length === 0) return existing;
      return this.repository.update(viewer.id, patch);
    }

    return this.repository.insert({
      userId: viewer.id,
      displayName: input.displayName ?? viewer.name,
      handle: input.handle ?? null,
      bio: input.bio ?? null,
    });
  }
}
