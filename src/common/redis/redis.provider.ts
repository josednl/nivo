import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { Redis } from 'ioredis';

export const REDIS_PUBLISHER = 'REDIS_PUBLISHER';
export const REDIS_SUBSCRIBER = 'REDIS_SUBSCRIBER';

function buildRedisUrl(): string {
  const url = process.env.REDIS_URL;

  if (!url) {
    throw new Error('REDIS_URL is required for the realtime layer');
  }

  return url;
}

@Injectable()
export class RedisProvider implements OnModuleInit, OnModuleDestroy {
  private pub?: Redis;
  private sub?: Redis;

  async onModuleInit(): Promise<void> {
    const url = buildRedisUrl();

    this.pub = new Redis(url);
    this.sub = new Redis(url);

    await Promise.all([this.pub.connect(), this.sub.connect()]);
    await Promise.all([this.pub.ping(), this.sub.ping()]);
  }

  async onModuleDestroy(): Promise<void> {
    await Promise.all([this.pub?.quit(), this.sub?.quit()]);
  }

  get publisher(): Redis {
    if (!this.pub) {
      throw new Error('Redis publisher not initialized');
    }
    return this.pub;
  }

  get subscriber(): Redis {
    if (!this.sub) {
      throw new Error('Redis subscriber not initialized');
    }
    return this.sub;
  }
}

export const redisProvider = {
  provide: REDIS_PUBLISHER,
  useExisting: RedisProvider,
};

export const redisSubscriberProvider = {
  provide: REDIS_SUBSCRIBER,
  useExisting: RedisProvider,
};
