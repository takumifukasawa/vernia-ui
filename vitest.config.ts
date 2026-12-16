import { resolve } from 'node:path';
import { defineConfig } from 'vitest/config';

const root = import.meta.dirname;

export default defineConfig({
  resolve: {
    alias: [
      { find: /^vernia-ui\/experimental$/, replacement: resolve(root, 'src/experimental.ts') },
      { find: /^vernia-ui$/, replacement: resolve(root, 'src/index.ts') },
    ],
  },
  test: {
    include: ['src/**/*.test.{ts,tsx}', 'playground/**/*.test.{ts,tsx}'],
    passWithNoTests: false,
  },
});
