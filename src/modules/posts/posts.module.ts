import { Module } from '@nestjs/common';
import { AuthModule } from '#modules/auth/index.js';
import { FollowsModule } from '#modules/follows/index.js';
import { NotificationsModule } from '#modules/notifications/index.js';
import { PostsRepository } from './infrastructure/posts.repository.js';
import { CreatePostService } from './application/create-post.service.js';
import { DeletePostService } from './application/delete-post.service.js';
import { FeedService } from './application/feed.service.js';
import { GetPostService } from './application/get-post.service.js';
import { UpdatePostService } from './application/update-post.service.js';
import { PostsResolver } from './presentation/posts.resolver.js';

@Module({
  imports: [AuthModule, FollowsModule, NotificationsModule],
  providers: [
    PostsRepository,
    CreatePostService,
    DeletePostService,
    GetPostService,
    UpdatePostService,
    FeedService,
    PostsResolver,
  ],
  exports: [
    CreatePostService,
    DeletePostService,
    GetPostService,
    UpdatePostService,
    FeedService,
    PostsResolver,
  ],
})
export class PostsModule {}
