import { UseGuards } from '@nestjs/common';
import { Args, Mutation, Query, Resolver } from '@nestjs/graphql';
import { AuthGuard, CurrentUser } from '#modules/auth/index.js';
import { ZodValidationPipe, type AuthUser } from '#common/graphql/index.js';
import { CreateCommentService } from '../application/create-comment.service.js';
import { DeleteCommentService } from '../application/delete-comment.service.js';
import { ListCommentsService } from '../application/list-comments.service.js';
import { createCommentSchema } from './create-comment.zod.js';
import { deleteCommentSchema } from './delete-comment.zod.js';
import { listCommentsSchema } from './list-comments.zod.js';
import {
  CommentType,
  CreateCommentInputType,
  DeleteCommentResult,
  ListCommentsArgs,
} from './comments.types.js';

@Resolver(() => CommentType)
export class CommentsResolver {
  constructor(
    private readonly createCommentService: CreateCommentService,
    private readonly listCommentsService: ListCommentsService,
    private readonly deleteCommentService: DeleteCommentService,
  ) {}

  private toCommentType(row: {
    id: string;
    postId: string;
    authorId: string;
    content: string;
    createdAt: Date;
  }): CommentType {
    const result = new CommentType();
    result.id = row.id;
    result.postId = row.postId;
    result.authorId = row.authorId;
    result.content = row.content;
    result.createdAt = row.createdAt;
    return result;
  }

  @Query(() => [CommentType], { name: 'comments' })
  async comments(
    @Args(new ZodValidationPipe(listCommentsSchema)) args: ListCommentsArgs,
  ): Promise<CommentType[]> {
    const offset = args.offset ?? 0;
    const limit = Math.min(args.limit ?? 20, 50);
    const rows = await this.listCommentsService.list(args.postId, offset, limit);
    return rows.map((row) => this.toCommentType(row));
  }

  @Mutation(() => CommentType, { name: 'createComment' })
  @UseGuards(AuthGuard)
  async createComment(
    @CurrentUser() viewer: AuthUser,
    @Args('input', new ZodValidationPipe(createCommentSchema)) input: CreateCommentInputType,
  ): Promise<CommentType> {
    return this.toCommentType(
      await this.createCommentService.create({ id: viewer.id, name: viewer.name }, input),
    );
  }

  @Mutation(() => DeleteCommentResult, { name: 'deleteComment' })
  @UseGuards(AuthGuard)
  async deleteComment(
    @CurrentUser() viewer: AuthUser,
    @Args('id', new ZodValidationPipe(deleteCommentSchema)) id: string,
  ): Promise<DeleteCommentResult> {
    const deletedId = await this.deleteCommentService.delete({ id: viewer.id }, id);
    const result = new DeleteCommentResult();
    result.id = deletedId;
    return result;
  }
}
