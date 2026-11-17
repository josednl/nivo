import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';
import tsconfigPaths from 'vite-tsconfig-paths';

const srcDir = fileURLToPath(new URL('./src', import.meta.url));

export default defineConfig({
  plugins: [tsconfigPaths()],
  resolve: {
    alias: {
      '#common': `${srcDir}/common`,
      '#modules': `${srcDir}/modules`,
    },
  },
  test: {
    globals: true,
    root: './',
    include: ['**/*.integration-spec.ts'],
    setupFiles: ['./test/setup/e2e.setup.ts'],
    fileParallelism: false,
  },
});
