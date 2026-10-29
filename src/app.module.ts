import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { DatabaseModule } from '#common/database/index.js';

@Module({
  imports: [DatabaseModule],
  controllers: [AppController],
  providers: [],
})
export class AppModule {}
