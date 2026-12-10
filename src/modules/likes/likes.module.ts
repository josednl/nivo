import { Module } from '@nestjs/common';
import { AuthModule } from '#modules/auth/index.js';
import { LikesRepository } from './infrastructure/likes.repository.js';
import { LikePostService } from './application/like-post.service.js';
import { UnlikePostService } from './application/unlike-post.service.js';
import { CountPostLikesService } from './application/count-post-likes.service.js';
import { LikesResolver } from './presentation/likes.resolver.js';

@Module({
  imports: [AuthModule],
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
