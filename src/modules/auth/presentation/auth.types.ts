import { Field, ObjectType } from '@nestjs/graphql';

@ObjectType('AuthUser')
export class AuthUserType {
  @Field(() => String)
  id!: string;

  @Field(() => String)
  email!: string;

  @Field(() => String)
  name!: string;

  @Field(() => String, { nullable: true })
  image!: string | null;

  @Field(() => Boolean)
  emailVerified!: boolean;
}
