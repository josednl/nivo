import { Module } from '@nestjs/common';
import { AuthModule } from '#modules/auth/index.js';
import { RedisModule } from '#common/redis/index.js';
import { AuthenticateSocketConnectionService } from './application/authenticate-socket-connection.service.js';
import { RealtimePublisher } from './application/realtime.publisher.js';
import { RealtimeGateway } from './presentation/realtime.gateway.js';

@Module({
  imports: [RedisModule, AuthModule],
  providers: [AuthenticateSocketConnectionService, RealtimePublisher, RealtimeGateway],
  exports: [AuthenticateSocketConnectionService, RealtimePublisher],
})
export class RealtimeModule {}
