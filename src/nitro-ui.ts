import core from './react-core.ts';
import { layer, mobileGlobals, setAll, TESTS } from './shared.ts';

const NITRO_UI = [
  'nitro-ui/no-dynamic-public-env',
  'nitro-ui/no-ios-symbol-on-android',
  'nitro-ui/no-lost-subscription',
  'nitro-ui/no-short-hex-color',
  'nitro-ui/no-unstarted-animation',
];

const CRASHES = ['react-doctor/rn-no-falsy-and-render', 'react-doctor/rn-no-raw-text'];

const REACT_NATIVE_ONLY = [
  '@expo/*',
  '@react-navigation/bottom-tabs',
  '@react-navigation/native',
  '@react-navigation/native-stack',
  '@react-navigation/stack',
  '@shopify/flash-list',
  '@shopify/react-native-skia',
  'expo',
  'expo-*',
  'react-native',
  'react-native/*',
  'react-native-gesture-handler',
  'react-native-reanimated',
  'react-native-safe-area-context',
  'react-native-screens',
  'react-native-worklets',
];

const extension = import.meta.url.slice(import.meta.url.lastIndexOf('.'));

export default layer(core, {
  jsPlugins: [
    {
      name: 'nitro-ui',
      specifier: new URL(`nitro-ui-plugin${extension}`, import.meta.url).href,
    },
  ],
  overrides: [
    ...mobileGlobals.overrides,
    { files: ['**/*.ios.*'], rules: { 'nitro-ui/no-ios-symbol-on-android': 'off' } },
    {
      files: TESTS,
      rules: { 'nitro-ui/no-lost-subscription': 'off', 'react-doctor/rn-no-raw-text': 'off' },
    },
  ],
  rules: {
    ...mobileGlobals.rules,
    ...setAll([...NITRO_UI, ...CRASHES], 'error'),
    'no-restricted-imports': [
      'error',
      {
        patterns: [
          {
            group: REACT_NATIVE_ONLY,
            message:
              'NitroUI does not run on React Native. Use the NitroUI package for this, such as nitro-ui-renderer or nitro-ui-navigation.',
          },
        ],
      },
    ],
  },
});
