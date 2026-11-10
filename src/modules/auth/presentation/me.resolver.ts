import { Query, Resolver } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { AuthGuard } from './auth.guard.js';
import { CurrentUser } from './current-user.decorator.js';
import { AuthUserType } from './auth.types.js';
import type { AuthUser } from '#common/graphql/index.js';

@Resolver()
export class MeResolver {
  @Query(() => AuthUserType, { name: 'me' })
  @UseGuards(AuthGuard)
  me(@CurrentUser() user: AuthUser): AuthUserType {
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      image: user.image,
      emailVerified: user.emailVerified,
    } as AuthUserType;
  }
}
