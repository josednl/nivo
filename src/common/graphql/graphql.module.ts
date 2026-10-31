import { ApolloDriver, type ApolloDriverConfig } from '@nestjs/apollo';
import { Module } from '@nestjs/common';
import { GraphQLModule } from '@nestjs/graphql';
import { formatError } from '../errors/index.js';
import { PingResolver } from './ping.resolver.js';

@Module({
  imports: [
    GraphQLModule.forRoot<ApolloDriverConfig>({
      driver: ApolloDriver,
      autoSchemaFile: true,
      sortSchema: true,
      includeStacktraceInErrorResponses: false,
      formatError,
    }),
  ],
  providers: [PingResolver],
})
export class GraphqlConfigModule {}
