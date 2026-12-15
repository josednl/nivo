import { Module } from '@nestjs/common';
import { RedisModule } from '#common/redis/index.js';
import { RedisIoAdapter } from './presentation/redis-io.adapter.js';

@Module({
  imports: [RedisModule],
  providers: [RedisIoAdapter],
  exports: [RedisIoAdapter],
})
export class RealtimeModule {}
