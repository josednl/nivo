import { UseGuards } from '@nestjs/common';
import { Args, Mutation, Query, Resolver } from '@nestjs/graphql';
import { AuthGuard, CurrentUser } from '#modules/auth/index.js';
import { ZodValidationPipe, type AuthUser } from '#common/graphql/index.js';
import type { FollowRow } from '../infrastructure/follows.repository.js';
import { followListSchema } from './follow-list.zod.js';
import { followSchema } from './follow.zod.js';
import { FollowService } from '../application/follow.service.js';
import { FollowListArgs, FollowInputType, FollowType, UnfollowResult } from './follows.types.js';

@Resolver(() => FollowType)
export class FollowsResolver {
  constructor(private readonly followService: FollowService) {}

  private toFollowType(row: FollowRow): FollowType {
    const result = new FollowType();
    result.followerId = row.followerId;
    result.followingId = row.followingId;
    result.createdAt = row.createdAt;
    return result;
  }

  @Query(() => [FollowType], { name: 'followers' })
  async followers(
    @Args(new ZodValidationPipe(followListSchema)) args: FollowListArgs,
  ): Promise<FollowType[]> {
    const offset = args.offset ?? 0;
    const limit = Math.min(args.limit ?? 20, 50);
    const rows = await this.followService.listFollowers(args.userId, offset, limit);
    return rows.map((row) => this.toFollowType(row));
  }

  @Query(() => [FollowType], { name: 'following' })
  async following(
    @Args(new ZodValidationPipe(followListSchema)) args: FollowListArgs,
  ): Promise<FollowType[]> {
    const offset = args.offset ?? 0;
    const limit = Math.min(args.limit ?? 20, 50);
    const rows = await this.followService.listFollowing(args.userId, offset, limit);
    return rows.map((row) => this.toFollowType(row));
  }

  @Mutation(() => FollowType, { name: 'follow' })
  @UseGuards(AuthGuard)
  async follow(
    @CurrentUser() viewer: AuthUser,
    @Args('input', new ZodValidationPipe(followSchema)) input: FollowInputType,
  ): Promise<FollowType> {
    return this.toFollowType(await this.followService.follow({ id: viewer.id }, input));
  }

  @Mutation(() => UnfollowResult, { name: 'unfollow' })
  @UseGuards(AuthGuard)
  async unfollow(
    @CurrentUser() viewer: AuthUser,
    @Args('input', new ZodValidationPipe(followSchema)) input: FollowInputType,
  ): Promise<UnfollowResult> {
    const edge = await this.followService.unfollow({ id: viewer.id }, input);
    const result = new UnfollowResult();
    result.followerId = edge.followerId;
    result.followingId = edge.followingId;
    return result;
  }
}
