import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['src/server/**/*.spec.ts'],
    environment: 'node',
    env: {
      ER_SESSION_SECRET: 'test-only-secret-with-at-least-thirty-two-characters',
      ER_SESSION_TTL_MINUTES: '240',
    },
  },
});
