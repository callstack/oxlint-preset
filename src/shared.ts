import type { OxlintConfig } from 'oxlint';

type Rules = NonNullable<OxlintConfig['rules']>;
type Override = NonNullable<OxlintConfig['overrides']>[number];
type Layered = 'jsPlugins' | 'overrides' | 'plugins' | 'rules';

export type Preset = OxlintConfig & Required<Pick<OxlintConfig, 'env' | Layered>>;

export const TESTS = [
  '**/*.{test,spec,harness}.{js,jsx,ts,tsx,mjs,mts,cjs,cts}',
  '**/__tests__/**/*.{js,jsx,ts,tsx,mjs,mts,cjs,cts}',
];
export const TS = ['**/*.{ts,tsx,mts,cts}'];
export const JS = ['**/*.{js,jsx,mjs,cjs}'];

export const setAll = (names: Array<string>, value: 'error' | 'off'): Rules =>
  Object.fromEntries(names.map((name) => [name, value]));

export const layer = (
  parent: Preset,
  { jsPlugins = [], overrides = [], plugins = [], rules = {} }: Pick<OxlintConfig, Layered>,
): Preset => ({
  ...parent,
  jsPlugins: [...(parent.jsPlugins ?? []), ...(jsPlugins ?? [])],
  overrides: [...parent.overrides, ...overrides],
  plugins: [...(parent.plugins ?? []), ...(plugins ?? [])],
  rules: { ...parent.rules, ...rules },
});

export const onlyInUi = (rules: Array<string>): Override => ({
  files: ['**/*.{ts,mts,cts}'],
  excludeFiles: ['**/use*.ts', '**/*styles.ts'],
  rules: setAll(rules, 'off'),
});
