import { ArgsType, Field, InputType, ObjectType } from '@nestjs/graphql';

@ArgsType()
export class GetProfileArgs {
  @Field(() => String)
  handle!: string;
}

@ObjectType('Profile')
export class ProfileType {
  @Field(() => String, { nullable: true })
  handle!: string | null;

  @Field(() => String)
  displayName!: string;

  @Field(() => String, { nullable: true })
  bio!: string | null;
}

@InputType('UpdateProfileInput')
export class UpdateProfileInputType {
  @Field(() => String, { nullable: true })
  displayName?: string;

  @Field(() => String, { nullable: true })
  handle?: string;

  @Field(() => String, { nullable: true })
  bio?: string | null;
}
