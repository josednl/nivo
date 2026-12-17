import { Module } from '@nestjs/common';
import { AuthModule } from '#modules/auth/index.js';
import { NotificationsModule } from '#modules/notifications/index.js';
import { PostsModule } from '#modules/posts/index.js';
import { RealtimeModule } from '#modules/realtime/index.js';
import { CommentsRepository } from './infrastructure/comments.repository.js';
import { CreateCommentService } from './application/create-comment.service.js';
import { ListCommentsService } from './application/list-comments.service.js';
import { DeleteCommentService } from './application/delete-comment.service.js';
import { CommentsResolver } from './presentation/comments.resolver.js';

@Module({
  imports: [AuthModule, NotificationsModule, PostsModule, RealtimeModule],
  providers: [
    CommentsRepository,
    CreateCommentService,
    ListCommentsService,
    DeleteCommentService,
    CommentsResolver,
  ],
  exports: [CreateCommentService, ListCommentsService, DeleteCommentService, CommentsResolver],
})
export class CommentsModule {}
