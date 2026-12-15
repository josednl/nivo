import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { DatabaseModule } from '#common/database/index.js';
import { GraphqlConfigModule } from '#common/graphql/index.js';
import { AuthModule } from '#modules/auth/index.js';
import { RedisModule } from '#common/redis/index.js';
import { RealtimeModule } from '#modules/realtime/index.js';
import { UsersModule } from '#modules/users/index.js';
import { PostsModule } from '#modules/posts/index.js';
import { FollowsModule } from '#modules/follows/index.js';
import { LikesModule } from '#modules/likes/index.js';
import { NotificationsModule } from '#modules/notifications/index.js';
import { CommentsModule } from '#modules/comments/index.js';

@Module({
  imports: [
    DatabaseModule,
    GraphqlConfigModule,
    RedisModule,
    AuthModule,
    UsersModule,
    PostsModule,
    FollowsModule,
    LikesModule,
    NotificationsModule,
    CommentsModule,
    RealtimeModule,
  ],
  controllers: [AppController],
  providers: [],
})
export class AppModule {}
