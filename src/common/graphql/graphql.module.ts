import { ApolloDriver, type ApolloDriverConfig } from '@nestjs/apollo';
import { Module } from '@nestjs/common';
import { GraphQLModule } from '@nestjs/graphql';
import { formatError } from '../errors/index.js';
import { auth } from '#modules/auth/index.js';
import type { GraphQLContext, AuthUser, AuthSession } from './graphql-context.js';
import { PingResolver } from './ping.resolver.js';

@Module({
  imports: [
    GraphQLModule.forRootAsync<ApolloDriverConfig>({
      driver: ApolloDriver,
      useFactory: () => ({
        autoSchemaFile: true,
        sortSchema: true,
        includeStacktraceInErrorResponses: false,
        formatError,
        context: async ({ req, res }: { req: any; res: any }): Promise<GraphQLContext> => {
          let user: AuthUser | null = null;
          let session: AuthSession | null = null;
          let result: any = null;
          try {
            result = await (auth as any).api.getSession({ headers: req.headers });
          } catch {
            result = null;
          }
          const data = result?.response ?? result;
          if (data && typeof data === 'object') {
            const u = (data as any).user;
            const s = (data as any).session;
            if (u) {
              user = {
                id: u.id,
                email: u.email,
                name: u.name,
                image: u.image ?? null,
                emailVerified: Boolean(u.emailVerified),
              };
            }
            if (s) {
              session = {
                id: s.id,
                token: s.token,
                expiresAt: s.expiresAt instanceof Date ? s.expiresAt : new Date(s.expiresAt),
                userId: s.userId,
              };
            }
          }
          if (result?.headers) {
            try {
              const headers = result.headers as Headers;
              const setCookies =
                typeof headers.getSetCookie === 'function' ? headers.getSetCookie() : [];
              if (setCookies.length > 0) {
                res.setHeader('set-cookie', setCookies);
              } else {
                const cookie = headers.get('set-cookie');
                if (cookie) res.setHeader('set-cookie', cookie);
              }
            } catch {
              // ignore header application errors
            }
          }
          if (req) req.user = user;
          return { req, res, user, session };
        },
      }),
    }),
  ],
  providers: [PingResolver],
})
export class GraphqlConfigModule {}
