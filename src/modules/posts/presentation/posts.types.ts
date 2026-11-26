import { Field, ID, InputType, ObjectType } from '@nestjs/graphql';

@ObjectType('Post')
export class PostType {
  @Field(() => ID)
  id!: string;

  @Field(() => ID)
  authorId!: string;

  @Field()
  content!: string;

  @Field()
  createdAt!: Date;

  @Field()
  updatedAt!: Date;
}

@InputType('CreatePostInput')
export class CreatePostInputType {
  @Field()
  content!: string;
}

@InputType('UpdatePostInput')
export class UpdatePostInputType {
  @Field({ nullable: true })
  content?: string;
}

@ObjectType('DeletePostResult')
export class DeletePostResult {
  @Field(() => ID)
  id!: string;
}
