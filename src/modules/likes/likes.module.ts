import { Module } from '@nestjs/common';
import { AuthModule } from '#modules/auth/index.js';
import { NotificationsModule } from '#modules/notifications/index.js';
import { PostsModule } from '#modules/posts/index.js';
import { RealtimeModule } from '#modules/realtime/index.js';
import { LikesRepository } from './infrastructure/likes.repository.js';
import { LikePostService } from './application/like-post.service.js';
import { UnlikePostService } from './application/unlike-post.service.js';
import { CountPostLikesService } from './application/count-post-likes.service.js';
import { LikesResolver } from './presentation/likes.resolver.js';

@Module({
  imports: [AuthModule, NotificationsModule, PostsModule, RealtimeModule],
  providers: [
    LikesRepository,
    LikePostService,
    UnlikePostService,
    CountPostLikesService,
    LikesResolver,
  ],
  exports: [LikePostService, UnlikePostService, CountPostLikesService, LikesResolver],
})
export class LikesModule {}
