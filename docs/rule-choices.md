# Rule choices

The rule list of the presets is explicit, so an update of another preset cannot change it. This page explains the choices for people who use or maintain the presets.

## Rules that are off

We tested the presets on Callstack code, and turned off the rules that gave false reports or bad repairs.

| Rule                            | Reason                                                                                                                                                                         |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `no-unnecessary-condition`      | TypeScript does not see that a callback changes a variable. In React Native Testing Library, the rule reports `while (!finished)` in `waitFor`. A "repair" can break the code. |
| `require-await`                 | An agent can add a useless `await` to satisfy it.                                                                                                                              |
| `import/no-namespace`           | React Native Testing Library uses `import * as React`, and agent-device turned the rule off.                                                                                   |
| `react-native/no-inline-styles` | It is a warning in the Callstack ESLint preset, and these presets have no warnings. Colour literals are an error.                                                              |

In tests, the rules for type escapes, file size, accessibility, colour literals, raw text, React Compiler and effects are off.

## Why JSDoc is permitted on all exports

`no-excuses/no-comments` can permit JSDoc only on the public API, with `jsdoc: 'public'`. This is not the default here. Applications have no public API, and many libraries export build output. The rule then cannot find the source files without `entries`.

## Use the presets with NitroUI

[NitroUI](https://github.com/margelo/nitro-ui) has no preset, because only two rules are specific to it. Add them to the `react` preset, and turn off one rule for HTML text:

```ts
import react from '@callstack/oxlint-preset/react';
import { defineConfig } from 'oxlint';

export default defineConfig({
  extends: [react],
  env: react.env,
  ignorePatterns: ['**/.nitro/**', '**/nitrogen/generated/**'],
  rules: {
    'react-doctor/rn-no-raw-text': 'error',
    'react/no-unescaped-entities': 'off',
    'no-restricted-imports': [
      'error',
      { patterns: ['react-native', 'react-native/*', '@react-navigation/*', 'expo', 'expo-*'] },
    ],
  },
});
```

## Move from the Callstack ESLint preset

Old `eslint-disable` comments for rules that no longer run, such as `promise/*`, are reported as unused. Remove them. Flow and formatting rules are not included.

## Review new nkzw rules

`@nkzw/oxlint-config` is pinned, and the presets use only its `quality/*` rules. After you update it, run:

```sh
pnpm upstream
```

The script lists the nkzw rules that have no decision. Add each rule to a preset, or to `src/rejected.ts` with a reason.

## Next

- [Choose a preset](../README.md#choose-a-preset)
- [Add a preset to existing code](../README.md#add-a-preset-to-existing-code)
