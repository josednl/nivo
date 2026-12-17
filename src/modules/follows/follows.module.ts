import { Module } from '@nestjs/common';
import { AuthModule } from '#modules/auth/index.js';
import { NotificationsModule } from '#modules/notifications/index.js';
import { RealtimeModule } from '#modules/realtime/index.js';
import { FollowsRepository } from './infrastructure/follows.repository.js';
import { FollowService } from './application/follow.service.js';
import { FollowsResolver } from './presentation/follows.resolver.js';

@Module({
  imports: [AuthModule, NotificationsModule, RealtimeModule],
  providers: [FollowsRepository, FollowService, FollowsResolver],
  exports: [FollowService, FollowsResolver],
})
export class FollowsModule {}
