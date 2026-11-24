import { Test, type TestingModuleBuilder } from '@nestjs/testing';
import { DatabaseModule } from '#common/database/index.js';
import { PostsModule } from './posts.module.js';

export function composePostsModule(
  configure: (builder: TestingModuleBuilder) => TestingModuleBuilder = (builder) => builder,
) {
  return configure(Test.createTestingModule({ imports: [DatabaseModule, PostsModule] }));
}
