import type { OxlintConfig } from 'oxlint';

type Rules = NonNullable<OxlintConfig['rules']>;
type Override = NonNullable<OxlintConfig['overrides']>[number];
type Layered = 'jsPlugins' | 'overrides' | 'plugins' | 'rules';

export type Preset = OxlintConfig & Required<Pick<OxlintConfig, 'env' | Layered>>;

const EXTENSIONS = '{js,jsx,ts,tsx,mjs,mts,cjs,cts}';
export const TESTS = [
  `**/*.{test,spec,harness}.${EXTENSIONS}`,
  `**/*.{test,spec,harness}.{android,ios,native,web}.${EXTENSIONS}`,
  `**/{__tests__,test,tests}/**/*.${EXTENSIONS}`,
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

export const MOBILE_GLOBALS: Override = {
  files: JS,
  globals: {
    __DEV__: 'readonly',
    XMLHttpRequest: 'readonly',
    alert: 'readonly',
    cancelAnimationFrame: 'readonly',
    localStorage: 'off',
    requestAnimationFrame: 'readonly',
    sessionStorage: 'off',
  },
};
