# @callstack/oxlint-preset

Strict [Oxlint](https://oxc.rs/docs/guide/usage/linter) presets for code that agents write.

## Presets

Import one preset. There is no default export path, so each project must name its stack.

| Preset           | Use it for                                                        | Active rules |
| ---------------- | ----------------------------------------------------------------- | ------------ |
| `./node`         | TypeScript and Node.js                                            | 185          |
| `./react`        | React on the web (includes `./node`)                              | 237          |
| `./react-native` | React Native and Expo (includes `./node` and React, no DOM rules) | 250          |

## Strictness

There is one level: strict. All active rules are errors. If a rule does not fit a project, turn it off in the `rules` of that project.

To add the preset to an existing repository:

1. Add the preset and turn off each rule that fails.
2. Turn on one rule at a time, and repair its reports in one commit.
3. For a rule that stays off, write the reason in the configuration.

## Usage

The package is not on npm yet. It needs Node.js 22.18 or later, Oxlint 1.99 or later, and `tsrs` for the rules that use types.

```ts
// oxlint.config.ts
import reactNative from '@callstack/oxlint-preset/react-native';
import { defineConfig } from 'oxlint';

export default defineConfig({
  extends: [reactNative],
  env: reactNative.env,
});
```

Oxlint does not read `env` from `extends`, so set it as in the example.

## Sources

The rule list is our own and explicit.

- **Started from** the rule list of `@nkzw/oxlint-config` 4.2.1. `src/rejected.ts` has the nkzw rules that we do not use, each with a reason.
- **Dependency:** nkzw is pinned only for its custom rules (`quality/*`). Its rule list has no effect on this preset.
- **New nkzw rules:** update nkzw, then run `pnpm upstream`. The script lists the rules that have no decision.
- **`@cloudflare/oxlint-config`**: the `no-unsafe-*` family, no `!`, exhaustive `switch`, type rules relaxed in tests.
- **`@callstack/eslint-config`**: optional chaining, restricted globals, no floating promises, raw text, unused styles, colour literals, accessibility.

## Added for agents

| Agent habit                      | Rules                                                                                                  |
| -------------------------------- | ------------------------------------------------------------------------------------------------------ |
| Silences the type checker        | `no-explicit-any`, `no-unsafe-type-assertion`, `no-non-null-assertion`, `ban-ts-comment` with a reason |
| Excuses unclear code in comments | `no-excuses/no-comments`                                                                               |
| Uses old APIs from training data | `no-deprecated`, `rn-no-deprecated-modules`, `rn-prefer-pressable`                                     |
| Writes tests that prove nothing  | `expect-expect`, `no-conditional-expect`, `no-disabled-tests`                                          |
| Makes files and functions grow   | `complexity` 15, `max-depth` 3, `max-params` 4, `max-lines` 500                                        |
| Uses effects for derived state   | nine `react-doctor` effect rules, React Compiler rules                                                 |

## Comments

[`no-excuses/no-comments`](https://github.com/mdjastrzebski/oxlint-plugin-no-excuses) reports code comments, also in tests. These comments are permitted:

- JSDoc on exported items.
- Directives with a reason in the same comment.
- Comments with a link to an issue, a pull request or an RFC.
- License headers.

A library can be stricter and permit JSDoc only on its public API:

```ts
rules: {
  'no-excuses/no-comments': ['error', { jsdoc: 'public', entries: ['src/index.ts'] }],
},
```

This is not the default, because applications have no public API, and many libraries export build output. The rule cannot find their source files without `entries`.

## Turned off after the tests on Callstack code

- **`no-unnecessary-condition`:** TypeScript does not see a variable that changes in a callback. In React Native Testing Library (RNTL), the rule reports `while (!finished)` in `waitFor`. It also reports checks that protect callers without types. A "repair" can break the code.
- **`require-await`** (an error in the Callstack ESLint preset): an agent can add a useless `await` to satisfy it.
- **`no-namespace`:** RNTL uses `import * as React`, and agent-device turned the rule off.
- **In tests:** type escapes, size of files, accessibility, colour literals, raw text, React Compiler and effect rules. The RNTL ESLint config relaxes many of the same rules.
- **Inline styles in React Native:** a warning in the Callstack ESLint preset. Colour literals are an error here.

## NitroUI

NitroUI has no preset yet, because only two rules are specific to it. Add them to `./react`, and turn off one rule for HTML text:

```js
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

## Limits

- React and React Native rules from JS plugins do not run on plain `.ts` files, except `use*.ts` and `*styles.ts`. This keeps large repositories fast.
- The fix of `prefer-at` can cause a type error if `noUncheckedIndexedAccess` is off in `tsconfig.json`.
- A migration from the Callstack ESLint preset leaves unused `eslint-disable` comments, for example for `promise/*`. The preset reports them.
- `react/refs` reports the builder API of react-native-gesture-handler (most of the 22 reports in the agent-device test app). Not solved yet.
- Oxlint has no `import/no-extraneous-dependencies`. The Callstack ESLint preset has it.
- `no-excuses/no-comments` has no autofix, and it makes many reports in old code: 284 in RNTL. Turn it off first, and adopt it in small steps.
- Flow and formatting rules are not included.

## Development

```sh
pnpm install
pnpm test
pnpm lint
pnpm format
pnpm build
```

`pnpm lint` uses the `./node` preset on this repository.

## License

[MIT](LICENSE)
