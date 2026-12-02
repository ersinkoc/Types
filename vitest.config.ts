import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    // examples/ import the package by name (tests/examples runs them against the source)
    alias: { '@oxog/types': fileURLToPath(new URL('./src/index.ts', import.meta.url)) },
  },
  test: {
    globals: true,
    environment: 'node',
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      // vitest 4 dropped `coverage.all`: list the sources so unloaded files still count
      include: ['src/**/*.ts'],
      exclude: [
        'node_modules/',
        'dist/',
        'examples/',
        'tests/',
        'website/',
        'scripts/',
        'docs/',
        '**/*.d.ts',
        '**/*.config.*',
        'src/events.ts',
        'src/index.ts',
        'src/plugin.ts',
        'src/utils.ts',
      ],
      thresholds: {
        branches: 100,
        functions: 100,
        lines: 100,
        statements: 100,
      },
    },
    testTimeout: 10000,
    hookTimeout: 10000,
  },
});
