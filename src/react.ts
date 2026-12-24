import core from './react-core.ts';
import { layer, type Preset, setAll } from './shared.ts';

const DOM = [
  'jsx-a11y/alt-text',
  'jsx-a11y/anchor-is-valid',
  'jsx-a11y/aria-props',
  'jsx-a11y/aria-role',
  'jsx-a11y/click-events-have-key-events',
  'jsx-a11y/label-has-associated-control',
  'jsx-a11y/role-has-required-aria-props',
  'jsx-a11y/role-supports-aria-props',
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

const web = layer(core, { plugins: ['jsx-a11y'], rules: setAll(DOM, 'error') });

const preset: Preset = { ...web, env: { ...web.env, browser: true } };

export default preset;
