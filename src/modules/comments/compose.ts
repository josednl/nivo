import { Test, type TestingModuleBuilder } from '@nestjs/testing';
import { DatabaseModule } from '#common/database/index.js';
import { CommentsModule } from './comments.module.js';

export function composeCommentsModule(
  configure: (builder: TestingModuleBuilder) => TestingModuleBuilder = (builder) => builder,
) {
  return configure(Test.createTestingModule({ imports: [DatabaseModule, CommentsModule] }));
}
