import { ApolloDriver, type ApolloDriverConfig } from '@nestjs/apollo';
import { Module } from '@nestjs/common';
import { GraphQLModule } from '@nestjs/graphql';
import type { Response } from 'express';
import { formatError } from '#common/errors/index.js';
import { resolveSessionFromHeaders } from './graphql.session.js';
import type { GraphQLContext, GraphQLRequest } from './graphql-context.js';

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
          const { user, session, responseHeaders } = await resolveSessionFromHeaders(req.headers);

          if (responseHeaders) {
            const setCookies = responseHeaders.getSetCookie();

            if (setCookies.length > 0) {
              res.setHeader('set-cookie', setCookies);
            } else {
              const cookie = responseHeaders.get('set-cookie');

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
  providers: [],
})
export class GraphqlConfigModule {}
