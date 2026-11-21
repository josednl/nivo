import { Args, Mutation, Query, Resolver } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { AuthGuard, CurrentUser } from '#modules/auth/index.js';
import type { AuthUser } from '#common/graphql/index.js';
import { ZodValidationPipe } from '#common/graphql/index.js';
import { GetProfileService } from '../application/get-profile.service.js';
import { UpdateProfileService } from '../application/update-profile.service.js';
import type { ProfileRow } from '../infrastructure/profiles.repository.js';
import { getProfileSchema } from './get-profile.zod.js';
import { updateProfileSchema } from './update-profile.zod.js';
import { GetProfileArgs, ProfileType, UpdateProfileInputType } from './profiles.types.js';

function toProfileType(row: ProfileRow): ProfileType {
  const profile = new ProfileType();
  profile.handle = row.handle;
  profile.displayName = row.displayName;
  profile.bio = row.bio;
  return profile;
}

@Resolver()
export class ProfilesResolver {
  constructor(
    private readonly getProfileService: GetProfileService,
    private readonly updateProfileService: UpdateProfileService,
  ) {}

  @Query(() => ProfileType, { name: 'profile' })
  async profile(
    @Args(new ZodValidationPipe(getProfileSchema)) args: GetProfileArgs,
  ): Promise<ProfileType> {
    const profile = await this.getProfileService.get(args.handle);
    return toProfileType(profile);
  }

  @Mutation(() => ProfileType, { name: 'updateProfile' })
  @UseGuards(AuthGuard)
  async updateProfile(
    @CurrentUser() viewer: AuthUser,
    @Args('input', new ZodValidationPipe(updateProfileSchema)) input: UpdateProfileInputType,
  ): Promise<ProfileType> {
    const profile = await this.updateProfileService.update(
      { id: viewer.id, name: viewer.name },
      input,
    );
    return toProfileType(profile);
  }
}
