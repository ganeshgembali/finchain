import { defineConfig } from 'vitest/config';

// Unit and API tests: fast, offline, in-memory repositories. No database required.
export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    exclude: ['tests/integration/**', 'node_modules/**'],
    clearMocks: true,
  },
});
