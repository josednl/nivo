import { UseGuards } from '@nestjs/common';
import { Args, Mutation, Query, Resolver } from '@nestjs/graphql';
import { AuthGuard, CurrentUser } from '#modules/auth/index.js';
import { ZodValidationPipe } from '#common/graphql/index.js';
import type { AuthUser } from '#common/graphql/index.js';
import type { PostRow } from '../infrastructure/posts.repository.js';
import { createPostSchema } from './create-post.zod.js';
import { getPostSchema } from './get-post.zod.js';
import { updatePostSchema } from './update-post.zod.js';
import { CreatePostService } from '../application/create-post.service.js';
import { DeletePostService } from '../application/delete-post.service.js';
import { GetPostService } from '../application/get-post.service.js';
import { UpdatePostService } from '../application/update-post.service.js';
import {
  CreatePostInputType,
  DeletePostResult,
  PostType,
  UpdatePostInputType,
} from './posts.types.js';

@Resolver(() => PostType)
export class PostsResolver {
  constructor(
    private readonly createPostService: CreatePostService,
    private readonly getPostService: GetPostService,
    private readonly updatePostService: UpdatePostService,
    private readonly deletePostService: DeletePostService,
  ) {}

  private toPostType(post: PostRow): PostType {
    const result = new PostType();
    result.id = post.id;
    result.authorId = post.authorId;
    result.content = post.content;
    result.createdAt = post.createdAt;
    result.updatedAt = post.updatedAt;
    return result;
  }

  @Query(() => PostType, { name: 'post' })
  async post(@Args('id', new ZodValidationPipe(getPostSchema)) id: string) {
    return this.toPostType(await this.getPostService.get(id));
  }

  @Mutation(() => PostType, { name: 'createPost' })
  @UseGuards(AuthGuard)
  async createPost(
    @CurrentUser() viewer: AuthUser,
    @Args('input', new ZodValidationPipe(createPostSchema)) input: CreatePostInputType,
  ) {
    return this.toPostType(await this.createPostService.create(viewer, input));
  }

  @Mutation(() => PostType, { name: 'updatePost' })
  @UseGuards(AuthGuard)
  async updatePost(
    @CurrentUser() viewer: AuthUser,
    @Args('id', new ZodValidationPipe(getPostSchema)) id: string,
    @Args('input', new ZodValidationPipe(updatePostSchema)) input: UpdatePostInputType,
  ) {
    return this.toPostType(await this.updatePostService.update(viewer, id, input));
  }

  @Mutation(() => DeletePostResult, { name: 'deletePost' })
  @UseGuards(AuthGuard)
  async deletePost(
    @CurrentUser() viewer: AuthUser,
    @Args('id', new ZodValidationPipe(getPostSchema)) id: string,
  ) {
    const deletedId = await this.deletePostService.delete(viewer, id);
    const result = new DeletePostResult();
    result.id = deletedId;
    return result;
  }
}
