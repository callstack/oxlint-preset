import node from './node.ts';
import { layer, onlyInUi, setAll, TESTS } from './shared.ts';

const HOOKS = [
  '@nkzw/require-use-effect-arguments',
  'react/exhaustive-deps',
  'react/rules-of-hooks',
];

const COMPILER = [
  'react/error-boundaries',
  'react/globals',
  'react/immutability',
  'react/incompatible-library',
  'react/preserve-manual-memoization',
  'react/purity',
  'react/refs',
  'react/rule-suppression',
  'react/set-state-in-effect',
  'react/set-state-in-render',
  'react/static-components',
  'react/unsupported-syntax',
  'react/use-memo',
];

const COMPONENTS = [
  'react/display-name',
  'react/jsx-key',
  'react/jsx-no-comment-textnodes',
  'react/jsx-no-duplicate-props',
  'react/jsx-no-undef',
  'react/jsx-props-no-spread-multi',
  'react/no-array-index-key',
  'react/no-children-prop',
  'react/no-direct-mutation-state',
  'react/no-is-mounted',
  'react/no-object-type-as-default-prop',
  'react/no-string-refs',
  'react/no-unstable-nested-components',
  'react/require-render-return',
  'react/self-closing-comp',
];

const EFFECTS = [
  'react-doctor/effect-needs-cleanup',
  'react-doctor/no-adjust-state-on-prop-change',
  'react-doctor/no-chain-state-updates',
  'react-doctor/no-derived-state',
  'react-doctor/no-event-handler',
  'react-doctor/no-initialize-state',
  'react-doctor/no-pass-data-to-parent',
  'react-doctor/no-pass-live-state-to-parent',
  'react-doctor/no-reset-all-state-on-prop-change',
];

export default layer(node, {
  jsPlugins: [
    { name: '@nkzw', specifier: import.meta.resolve('@nkzw/eslint-plugin') },
    { name: 'react-doctor', specifier: import.meta.resolve('oxlint-plugin-react-doctor') },
  ],
  overrides: [onlyInUi(EFFECTS), { files: TESTS, rules: setAll([...COMPILER, ...EFFECTS], 'off') }],
  plugins: ['react'],
  rules: {
    ...setAll([...HOOKS, ...COMPILER, ...COMPONENTS, ...EFFECTS], 'error'),
    'typescript/no-misused-promises': ['error', { checksVoidReturn: { attributes: false } }],
  },
});
