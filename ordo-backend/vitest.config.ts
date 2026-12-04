import { defineConfig } from 'vitest/config';

// Set before any application module is imported, so `src/config/env.ts`
// validates against the test environment. The compose test service sets this
// too; this keeps a bare `npm test` honest as well.
process.env.NODE_ENV ??= 'test';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    globalSetup: ['tests/global-setup.ts'],
    setupFiles: ['tests/setup.ts'],
    // The integration tests share one database; running files in parallel
    // would let them truncate each other's fixtures mid-assertion.
    fileParallelism: false,
    testTimeout: 20_000,
    hookTimeout: 30_000,
  },
});
