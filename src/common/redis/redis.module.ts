import { Global, Module } from '@nestjs/common';
import {
  RedisProvider,
  REDIS_PUBLISHER,
  REDIS_SUBSCRIBER,
  redisProvider,
  redisSubscriberProvider,
} from './redis.provider.js';

@Global()
@Module({
  providers: [RedisProvider, redisProvider, redisSubscriberProvider],
  exports: [RedisProvider, REDIS_PUBLISHER, REDIS_SUBSCRIBER],
})
export class RedisModule {}
