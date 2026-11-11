import { ApolloDriver, type ApolloDriverConfig } from '@nestjs/apollo';
import { Module } from '@nestjs/common';
import { GraphQLModule } from '@nestjs/graphql';
import type { Response } from 'express';
import { formatError } from '../errors/index.js';
import { auth } from '#modules/auth/index.js';
import type { GraphQLContext, GraphQLRequest, AuthUser, AuthSession } from './graphql-context.js';
import { PingResolver } from './ping.resolver.js';

function toHeaders(headers: GraphQLRequest['headers']): Headers {
  const result = new Headers();

  for (const [key, value] of Object.entries(headers)) {
    if (value === undefined) continue;

    const normalizedValue = Array.isArray(value)
      ? key.toLowerCase() === 'cookie'
        ? value.join('; ')
        : value.join(', ')
      : value;

    result.set(key, normalizedValue);
  }

  return result;
}

@Module({
  imports: [
    GraphQLModule.forRootAsync<ApolloDriverConfig>({
      driver: ApolloDriver,
      useFactory: () => ({
        autoSchemaFile: true,
        sortSchema: true,
        includeStacktraceInErrorResponses: false,
        formatError,

        context: async ({
          req,
          res,
        }: {
          req: GraphQLRequest;
          res: Response;
        }): Promise<GraphQLContext> => {
          const result = await auth.api.getSession({
            headers: toHeaders(req.headers),
            returnHeaders: true,
          });

          const data = result?.response ?? null;

          const user: AuthUser | null = data?.user
            ? {
                id: data.user.id,
                email: data.user.email,
                name: data.user.name,
                image: data.user.image ?? null,
                emailVerified: Boolean(data.user.emailVerified),
              }
            : null;

          const session: AuthSession | null = data?.session
            ? {
                id: data.session.id,
                token: data.session.token,
                expiresAt:
                  data.session.expiresAt instanceof Date
                    ? data.session.expiresAt
                    : new Date(data.session.expiresAt),
                userId: data.session.userId,
              }
            : null;

          if (result?.headers) {
            const setCookies = result.headers.getSetCookie();

            if (setCookies.length > 0) {
              res.setHeader('set-cookie', setCookies);
            } else {
              const cookie = result.headers.get('set-cookie');

              if (cookie) {
                res.setHeader('set-cookie', cookie);
              }
            }
          }

          req.user = user;

          return {
            req,
            res,
            user,
            session,
          };
        },
      }),
    }),
  ],
  providers: [PingResolver],
})
export class GraphqlConfigModule {}
