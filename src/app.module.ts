import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { DatabaseModule } from '#common/database/index.js';
import { GraphqlConfigModule } from '#common/graphql/index.js';
import { AuthModule } from '#modules/auth/index.js';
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
    AuthModule,
    UsersModule,
    PostsModule,
    FollowsModule,
    LikesModule,
    NotificationsModule,
    CommentsModule,
  ],
  controllers: [AppController],
  providers: [],
})
export class AppModule {}
