import { Module } from '@nestjs/common';
import { AuthModule } from '#modules/auth/index.js';
import { ProfilesRepository } from './infrastructure/profiles.repository.js';
import { GetProfileService } from './application/get-profile.service.js';
import { UpdateProfileService } from './application/update-profile.service.js';
import { ProfilesResolver } from './presentation/profiles.resolver.js';

@Module({
  imports: [AuthModule],
  providers: [ProfilesRepository, GetProfileService, UpdateProfileService, ProfilesResolver],
  exports: [GetProfileService, UpdateProfileService, ProfilesResolver],
})
export class UsersModule {}
