import core from './react-core.ts';
import { layer, setAll } from './shared.ts';

const DOM = [
  'jsx-a11y/alt-text',
  'react/button-has-type',
  'react/checked-requires-onchange-or-readonly',
  'react/jsx-no-script-url',
  'react/jsx-no-target-blank',
  'react/no-danger-with-children',
  'react/no-find-dom-node',
  'react/no-render-return-value',
  'react/no-unescaped-entities',
  'react/no-unknown-property',
  'react/void-dom-elements-no-children',
  'unicorn/prefer-dom-node-append',
];

export default layer(core, { plugins: ['jsx-a11y'], rules: setAll(DOM, 'error') });
