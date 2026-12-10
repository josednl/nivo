import { Test, type TestingModuleBuilder } from '@nestjs/testing';
import { DatabaseModule } from '#common/database/index.js';
import { LikesModule } from './likes.module.js';

export function composeLikesModule(
  configure: (builder: TestingModuleBuilder) => TestingModuleBuilder = (builder) => builder,
) {
  return configure(Test.createTestingModule({ imports: [DatabaseModule, LikesModule] }));
}
