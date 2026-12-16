import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import { IoAdapter } from '@nestjs/platform-socket.io';
import { createAdapter } from '@socket.io/redis-adapter';
import type { ServerOptions } from 'socket.io';
import { RedisProvider } from '#common/redis/index.js';

@Injectable()
export class RedisIoAdapter extends IoAdapter implements OnModuleInit {
  private adapterConstructor: ReturnType<typeof createAdapter> | null = null;

  constructor(
    @Inject(RedisProvider) private readonly redis: RedisProvider,
    httpServer: any,
  ) {
    super(httpServer);
  }

  async onModuleInit(): Promise<void> {
    this.adapterConstructor = createAdapter(this.redis.publisher, this.redis.subscriber);
  }

  createIOServer(port: number, options?: ServerOptions): any {
    const server = super.createIOServer(port, options);

    if (this.adapterConstructor) {
      server.adapter(this.adapterConstructor);
    }

    return server;
  }
}
