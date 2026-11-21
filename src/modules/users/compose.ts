import { Test, type TestingModuleBuilder } from '@nestjs/testing';
import { UsersModule } from './users.module.js';

export function composeUsersModule(
  configure: (builder: TestingModuleBuilder) => TestingModuleBuilder = (builder) => builder,
) {
  return configure(Test.createTestingModule({ imports: [UsersModule] }));
}
