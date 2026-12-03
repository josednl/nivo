import { Test, type TestingModuleBuilder } from '@nestjs/testing';
import { DatabaseModule } from '#common/database/index.js';
import { FollowsModule } from './follows.module.js';

export function composeFollowsModule(
  configure: (builder: TestingModuleBuilder) => TestingModuleBuilder = (builder) => builder,
) {
  return configure(Test.createTestingModule({ imports: [DatabaseModule, FollowsModule] }));
}
