import type { NestExpressApplication } from '@nestjs/platform-express';
import { NestFactory } from '@nestjs/core';
import { toNodeHandler } from 'better-auth/node';
import { AppModule } from './app.module.js';
import { auth } from '#modules/auth/index.js';

export async function createApp(): Promise<NestExpressApplication> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    bodyParser: false,
  });

  app.getHttpAdapter().getInstance().all('/api/auth/*splat', toNodeHandler(auth));

  app.useBodyParser('json');
  app.useBodyParser('urlencoded', { extended: true });

  return app;
}
