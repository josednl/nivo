import { Module } from '@nestjs/common';
import { AUTH } from './auth.constants.js';
import { auth } from './infrastructure/auth.config.js';
import { MeResolver } from './presentation/me.resolver.js';
import { AuthGuard } from './presentation/auth.guard.js';

@Module({
  providers: [{ provide: AUTH, useValue: auth }, MeResolver, AuthGuard],
  exports: [AUTH, AuthGuard],
})
export class AuthModule {}
