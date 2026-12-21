import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      // `server-only` throws outside the React server build; tests import server helpers directly.
      'server-only': fileURLToPath(new URL('./src/__tests__/server-only-stub.ts', import.meta.url)),
    },
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
    // Dates are formatted in a fixed zone so assertions do not depend on the machine.
    env: { TZ: 'Asia/Kolkata' },
  },
});
