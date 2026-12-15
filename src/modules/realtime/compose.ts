import { Test, type TestingModuleBuilder } from '@nestjs/testing';
import { RedisModule } from '#common/redis/index.js';
import { RealtimeModule } from './realtime.module.js';

export function composeRealtimeModule(
  configure: (builder: TestingModuleBuilder) => TestingModuleBuilder = (builder) => builder,
) {
  return configure(Test.createTestingModule({ imports: [RedisModule, RealtimeModule] }));
}
