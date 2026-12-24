import core from './react-core.ts';
import { layer, mobileGlobals, setAll, TESTS } from './shared.ts';

const REACT_NATIVE = [
  'rn-list-data-mapped',
  'rn-no-deep-imports',
  'rn-no-deprecated-modules',
  'rn-no-dimensions-get',
  'rn-no-falsy-and-render',
  'rn-no-image-children',
  'rn-no-legacy-expo-packages',
  'rn-no-legacy-shadow-styles',
  'rn-no-panresponder',
  'rn-no-raw-text',
  'rn-no-renderitem-key',
  'rn-no-scroll-state',
  'rn-no-scrollview-mapped-list',
  'rn-prefer-pressable',
  'rn-reanimated-4-no-removed-api',
  'rn-scrollview-flex-in-content-container',
].map((rule) => `react-doctor/${rule}`);

const ACCESSIBILITY = [
  'has-accessibility-props',
  'has-valid-accessibility-actions',
  'has-valid-accessibility-descriptors',
  'has-valid-accessibility-role',
  'has-valid-accessibility-state',
  'has-valid-accessibility-value',
  'no-nested-touchables',
].map((rule) => `react-native-a11y/${rule}`);

const STYLES = ['react-native/no-color-literals', 'react-native/no-unused-styles'];

export default layer(core, {
  jsPlugins: [
    { name: 'react-native', specifier: import.meta.resolve('oxlint-plugin-react-native') },
    {
      name: 'react-native-a11y',
      specifier: import.meta.resolve('eslint-plugin-react-native-a11y'),
    },
  ],
  overrides: [
    ...mobileGlobals.overrides,
    {
      files: ['**/*.{ts,mts,cts}'],
      excludeFiles: ['**/*{S,s}tyles.*', '**/use*.*'],
      rules: setAll([...STYLES, 'react-doctor/rn-no-dimensions-get'], 'off'),
    },
    {
      files: TESTS,
      rules: setAll([...ACCESSIBILITY, ...STYLES, 'react-doctor/rn-no-raw-text'], 'off'),
    },
  ],
  rules: {
    ...mobileGlobals.rules,
    ...setAll([...REACT_NATIVE, ...ACCESSIBILITY, ...STYLES], 'error'),
    'typescript/no-require-imports': [
      'error',
      { allow: ['\\.(png|jpe?g|webp|gif|svg|ttf|otf|mp3|mp4|json|lottie)$'] },
    ],
  },
});
