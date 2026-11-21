import { Injectable } from '@nestjs/common';
import { NotFoundError } from '#common/errors/index.js';
import { ProfilesRepository } from '../infrastructure/profiles.repository.js';

@Injectable()
export class GetProfileService {
  constructor(private readonly repository: ProfilesRepository) {}

  async get(handle: string) {
    const profile = await this.repository.findByHandle(handle);
    if (!profile) {
      throw new NotFoundError('Profile not found', { handle });
    }
    return profile;
  }
}
