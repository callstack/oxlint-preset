import { defineConfig } from 'oxlint';
import node from './src/node.ts';

export default defineConfig({
  extends: [node],
  env: node.env,
  ignorePatterns: ['dist', 'test/fixtures', 'vendor'],
  overrides: [{ files: ['scripts/**'], rules: { 'no-console': 'off' } }],
});
