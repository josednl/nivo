import { Module } from '@nestjs/common';
import { AuthModule } from '#modules/auth/index.js';
import { PostsRepository } from './infrastructure/posts.repository.js';
import { CreatePostService } from './application/create-post.service.js';
import { DeletePostService } from './application/delete-post.service.js';
import { GetPostService } from './application/get-post.service.js';
import { UpdatePostService } from './application/update-post.service.js';
import { PostsResolver } from './presentation/posts.resolver.js';

@Module({
  imports: [AuthModule],
  providers: [
    PostsRepository,
    CreatePostService,
    GetPostService,
    UpdatePostService,
    DeletePostService,
    PostsResolver,
  ],
  exports: [CreatePostService, GetPostService, UpdatePostService, DeletePostService, PostsResolver],
})
export class PostsModule {}
