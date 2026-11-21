import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { DatabaseModule } from '#common/database/index.js';
import { GraphqlConfigModule } from '#common/graphql/index.js';
import { AuthModule } from '#modules/auth/index.js';
import { UsersModule } from '#modules/users/index.js';

@Module({
  imports: [DatabaseModule, GraphqlConfigModule, AuthModule, UsersModule],
  controllers: [AppController],
  providers: [],
})
export class AppModule {}
