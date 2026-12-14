import { ArgsType, Field, ID, Int, InputType, ObjectType } from '@nestjs/graphql';

@ObjectType('Notification')
export class NotificationType {
  @Field(() => ID)
  id!: string;

  @Field(() => ID)
  recipientId!: string;

  @Field(() => ID)
  actorId!: string;

  @Field()
  type!: string;

  @Field(() => ID, { nullable: true })
  postId?: string | null;

  @Field(() => Date, { nullable: true })
  readAt?: Date | null;

  @Field()
  createdAt!: Date;
}

@ArgsType()
export class ListNotificationsArgs {
  @Field(() => Int, { nullable: true })
  offset?: number;

  @Field(() => Int, { nullable: true })
  limit?: number;
}
