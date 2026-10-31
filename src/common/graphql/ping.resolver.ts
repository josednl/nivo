import { Query, Resolver } from '@nestjs/graphql';

@Resolver()
export class PingResolver {
  @Query(() => Boolean, {
    name: '_ping',
    description: 'Temporary schema smoke query; removed when the first domain query lands.',
  })
  ping(): boolean {
    return true;
  }
}
