import { ArgsType, Field, ID, Int, InputType, ObjectType } from '@nestjs/graphql';

@ObjectType('Follow')
export class FollowType {
  @Field(() => ID)
  followerId!: string;

  @Field(() => ID)
  followingId!: string;

  @Field()
  createdAt!: Date;
}

@ObjectType('UnfollowResult')
export class UnfollowResult {
  @Field(() => ID)
  followerId!: string;

  @Field(() => ID)
  followingId!: string;
}

@InputType('FollowInput')
export class FollowInputType {
  @Field(() => ID)
  followingId!: string;
}

@ArgsType()
export class FollowListArgs {
  @Field(() => ID)
  userId!: string;

  @Field(() => Int, { nullable: true })
  offset?: number;

  @Field(() => Int, { nullable: true })
  limit?: number;
}
