import { Field, ID, Int, InputType, ObjectType, ArgsType } from '@nestjs/graphql';

@ObjectType('Comment')
export class CommentType {
  @Field(() => ID)
  id!: string;

  @Field(() => ID)
  postId!: string;

  @Field(() => ID)
  authorId!: string;

  @Field()
  content!: string;

  @Field()
  createdAt!: Date;
}

@InputType('CreateCommentInput')
export class CreateCommentInputType {
  @Field(() => ID)
  postId!: string;

  @Field()
  content!: string;
}

@ObjectType('DeleteCommentResult')
export class DeleteCommentResult {
  @Field(() => ID)
  id!: string;
}

@ArgsType()
export class ListCommentsArgs {
  @Field(() => ID)
  postId!: string;

  @Field(() => Int, { nullable: true })
  offset?: number;

  @Field(() => Int, { nullable: true })
  limit?: number;
}
