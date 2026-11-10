import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { GqlExecutionContext } from '@nestjs/graphql';
import { UnauthenticatedError } from '#common/errors/index.js';
import type { GraphQLContext } from '#common/graphql/index.js';

@Injectable()
export class AuthGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const gqlContext = GqlExecutionContext.create(context);
    const ctx = gqlContext.getContext<GraphQLContext>();
    if (!ctx?.user) {
      throw new UnauthenticatedError();
    }
    return true;
  }
}

export { AuthGuard as GqlAuthGuard };
export { AuthGuard as GqlAuth };
export { AuthGuard as AuthenticatedGuard };
