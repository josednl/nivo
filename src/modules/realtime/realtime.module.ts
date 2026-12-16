import { Module } from '@nestjs/common';
import { AuthModule } from '#modules/auth/index.js';
import { RedisModule } from '#common/redis/index.js';
import { RedisIoAdapter } from './presentation/redis-io.adapter.js';
import { AuthenticateSocketConnectionService } from './application/authenticate-socket-connection.service.js';
import { RealtimeGateway } from './presentation/realtime.gateway.js';

@Module({
  imports: [RedisModule, AuthModule],
  providers: [RedisIoAdapter, AuthenticateSocketConnectionService, RealtimeGateway],
  exports: [AuthenticateSocketConnectionService],
})
export class RealtimeModule {}
