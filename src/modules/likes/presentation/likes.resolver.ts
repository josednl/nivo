import { UseGuards } from '@nestjs/common';
import { Args, Int, Mutation, Parent, ResolveField, Resolver } from '@nestjs/graphql';
import { AuthGuard, CurrentUser } from '#modules/auth/index.js';
import { ZodValidationPipe, type AuthUser } from '#common/graphql/index.js';
import { PostType } from '#modules/posts/index.js';
import { LikePostService } from '../application/like-post.service.js';
import { UnlikePostService } from '../application/unlike-post.service.js';
import { CountPostLikesService } from '../application/count-post-likes.service.js';
import { likeSchema } from './like.zod.js';
import { LikeInputType, LikeResult } from './likes.types.js';

@Resolver(() => PostType)
export class LikesResolver {
  constructor(
    private readonly likePost: LikePostService,
    private readonly unlikePost: UnlikePostService,
    private readonly countPostLikes: CountPostLikesService,
  ) {}

  @ResolveField('likeCount', () => Int)
  likeCount(@Parent() post: PostType): Promise<number> {
    return this.countPostLikes.count(post.id);
  }

  @Mutation(() => LikeResult, { name: 'like' })
  @UseGuards(AuthGuard)
  async like(
    @CurrentUser() viewer: AuthUser,
    @Args('input', new ZodValidationPipe(likeSchema)) input: LikeInputType,
  ): Promise<LikeResult> {
    const { postId, likeCount } = await this.likePost.like({ id: viewer.id }, input);
    const result = new LikeResult();
    result.postId = postId;
    result.likeCount = likeCount;
    return result;
  }

  @Mutation(() => LikeResult, { name: 'unlike' })
  @UseGuards(AuthGuard)
  async unlike(
    @CurrentUser() viewer: AuthUser,
    @Args('input', new ZodValidationPipe(likeSchema)) input: LikeInputType,
  ): Promise<LikeResult> {
    const { postId, likeCount } = await this.unlikePost.unlike({ id: viewer.id }, input);
    const result = new LikeResult();
    result.postId = postId;
    result.likeCount = likeCount;
    return result;
  }
}
