import type { NestExpressApplication } from '@nestjs/platform-express';
import { NestFactory } from '@nestjs/core';
import { toNodeHandler } from 'better-auth/node';
import { AppModule } from './app.module.js';
import { auth } from '#modules/auth/index.js';
import { RedisProvider } from '#common/redis/index.js';
import { RedisIoAdapter } from '#modules/realtime/presentation/redis-io.adapter.js';

export async function createApp(): Promise<NestExpressApplication> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    bodyParser: false,
  });

  app.getHttpAdapter().getInstance().all('/api/auth/*splat', toNodeHandler(auth));

  app.useBodyParser('json');
  app.useBodyParser('urlencoded', { extended: true });

  const redisIoAdapter = new RedisIoAdapter(app.get(RedisProvider), app.getHttpServer());
  app.useWebSocketAdapter(redisIoAdapter);

  return app;
}
