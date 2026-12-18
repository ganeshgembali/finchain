import { defineConfig } from 'vitest/config';

// Integration tests: real MongoDB through the real Mongoose repositories.
// Requires MONGODB_TEST_URI (a dedicated test server; a throwaway database is created and dropped).
export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/integration/**/*.int.test.ts'],
    fileParallelism: false,
    testTimeout: 30_000,
    hookTimeout: 30_000,
  },
});
