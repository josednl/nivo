import { Field, ID, Int, InputType, ObjectType } from '@nestjs/graphql';

@ObjectType('LikeResult')
export class LikeResult {
  @Field(() => ID)
  postId!: string;

  @Field(() => Int)
  likeCount!: number;
}

@InputType('LikeInput')
export class LikeInputType {
  @Field(() => ID)
  postId!: string;
}
