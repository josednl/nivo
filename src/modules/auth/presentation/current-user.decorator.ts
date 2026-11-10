import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { GqlExecutionContext } from '@nestjs/graphql';
import type { GraphQLContext } from '#common/graphql/index.js';

export const CurrentUser = createParamDecorator((_data: unknown, context: ExecutionContext) => {
  const gqlContext = GqlExecutionContext.create(context);
  const ctx = gqlContext.getContext<GraphQLContext>();
  return ctx?.user ?? null;
});
