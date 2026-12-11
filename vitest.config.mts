import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['src/**/*.spec.ts'],
    exclude: ['src/xstorage/**', 'node_modules/**', 'dist/**'],
    coverage: { reportsDirectory: './coverage' },
  },
});
