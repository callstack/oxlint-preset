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

const extension = import.meta.url.slice(import.meta.url.lastIndexOf('.'));

export const ownPlugin = (name: string, path: string) => ({
  name,
  specifier: new URL(`${path}${extension}`, import.meta.url).href,
});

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

export const UNCLEAR_GLOBALS = [
  'event',
  'name',
  'length',
  'status',
  'parent',
  'top',
  'self',
  'find',
  'close',
  'open',
];

const NOT_ON_MOBILE = [
  '__dirname',
  '__filename',
  'Buffer',
  'document',
  'localStorage',
  'sessionStorage',
].map((name) => ({ message: 'It does not exist in a mobile app.', name }));

const TOOLS = ['**/*.config.*', '**/.*rc.*', '**/scripts/**'];

export const mobileGlobals: { overrides: Array<Override>; rules: Rules } = {
  overrides: [
    {
      files: JS,
      globals: {
        __DEV__: 'readonly',
        XMLHttpRequest: 'readonly',
        alert: 'readonly',
        cancelAnimationFrame: 'readonly',
        requestAnimationFrame: 'readonly',
      },
    },
    {
      env: { browser: true, node: false },
      files: ['**/*.web.*'],
      globals: { process: 'readonly' },
      rules: { 'no-restricted-globals': ['error', ...UNCLEAR_GLOBALS] },
    },
    {
      files: [...TOOLS, ...TESTS],
      rules: { 'no-restricted-globals': ['error', ...UNCLEAR_GLOBALS] },
    },
  ],
  rules: {
    'no-restricted-globals': [
      'error',
      { checkGlobalObject: true, globals: [...UNCLEAR_GLOBALS, ...NOT_ON_MOBILE] },
    ],
  },
};
