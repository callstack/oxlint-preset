# @callstack/oxlint-preset

**Strict [Oxlint](https://oxc.rs/docs/guide/usage/linter) presets for agentic coding in Node.js, React, React Native and NitroUI.**

Agents write code fast, and they repeat the same mistakes: type assertions, effects for derived state, comments that excuse unclear code. These presets report such mistakes as errors, so that the agent can repair them before you review the code.

## Choose a preset

| Preset         | Use it for                                    | Active rules |
| -------------- | --------------------------------------------- | ------------ |
| `node`         | TypeScript and Node.js                        | 209          |
| `react`        | React on the web                              | 268          |
| `nitro-ui`     | NitroUI apps, without rules for HTML          | 257          |
| `react-native` | React Native and Expo, without rules for HTML | 273          |

The `react`, `react-native` and `nitro-ui` presets include all rules of `node`. There is no default preset, so each project names its stack.

## Get started

You need Node.js 22.18 or later. [`tsrs`](https://www.npmjs.com/package/tsrs) runs the rules that use type information.

```sh
npm install --save-dev @callstack/oxlint-preset oxlint tsrs
```

Create `oxlint.config.ts` in the root of your project:

```ts
import reactNative from '@callstack/oxlint-preset/react-native';
import { defineConfig } from 'oxlint';

export default defineConfig({
  extends: [reactNative],
  env: reactNative.env,
});
```

Set `env` as in the example, because Oxlint does not read it from `extends`. Then run `npx oxlint`.

## What the presets catch

| Agent habit                      | Examples of rules                                                                |
| -------------------------------- | -------------------------------------------------------------------------------- |
| Silences the type checker        | `no-explicit-any`, `no-unsafe-type-assertion`, `ban-ts-comment`                  |
| Excuses unclear code in comments | `no-excuses/no-comments`                                                         |
| Uses old APIs from training data | `no-deprecated`, `rn-no-deprecated-modules`, `rn-prefer-pressable`               |
| Prints `[object Object]` in text | `no-base-to-string`, `restrict-template-expressions`                             |
| Leaves useless code              | `no-unnecessary-template-expression`, `no-unnecessary-type-conversion`           |
| Writes tests that prove nothing  | `expect-expect`, `no-conditional-expect`, `no-disabled-tests`                    |
| Makes files and functions grow   | `max-lines` (500), `complexity` (15), `max-params` (4), `max-depth` (3)          |
| Uses effects for derived state   | `no-derived-state`, `set-state-in-effect`, other React Compiler and effect rules |

The `nitro-ui` preset also has [rules for NitroUI mistakes](https://github.com/callstack/oxlint-preset/blob/main/docs/rule-choices.md#nitroui-rules) that TypeScript does not find. [Rule choices](https://github.com/callstack/oxlint-preset/blob/main/docs/rule-choices.md) explains which rules are off, and why.

## Change a rule

There is one level: strict. All active rules are errors, because agents and people ignore warnings. If a rule does not fit your project, turn it off in your configuration:

```ts
export default defineConfig({
  extends: [reactNative],
  env: reactNative.env,
  rules: {
    'react-native/no-color-literals': 'off',
  },
});
```

### Comments

[`no-excuses/no-comments`](https://github.com/mdjastrzebski/oxlint-plugin-no-excuses) reports comments in all presets, also in tests. It permits JSDoc on your public API, license headers, directives with a reason, and comments that start with `External fact:` or `Ref:`.

If you see `Cannot check JSDoc`, the rule cannot find your source entrypoints. Set `entries` for a library, or `jsdoc` for an app. [The comment rule](https://github.com/callstack/oxlint-preset/blob/main/docs/comments.md) shows how, and lists the other options.

## Add a preset to existing code

Expect many reports at first. Record them in a baseline, so that lint fails when a file gets more reports of a rule. Then repair the old reports in small pull requests, and run `npx oxlint --prune-suppressions` after each repair, because lint also fails when the baseline is too high. This repository has a skill that does this work with your agent:

```sh
npx skills add callstack/oxlint-preset
```

[Adopt a preset in an existing project](https://github.com/callstack/oxlint-preset/blob/main/docs/adoption.md) explains what to expect, what to decide and what to review.

## Known limits

Oxlint JS plugins are in alpha, so a new Oxlint version can break a plugin. Some rules also need a minimum version of React Native, Reanimated or `lib`. See [Known limits](https://github.com/callstack/oxlint-preset/blob/main/docs/known-limits.md) for the full list.

## Credits

- [`@nkzw/oxlint-config`](https://github.com/nkzw-tech/oxlint-config) by Christoph Nakazawa is the foundation of these presets. [Rule choices](https://github.com/callstack/oxlint-preset/blob/main/docs/rule-choices.md#rules-from-nkzw) explains what we changed.
- [`@cloudflare/oxlint-config`](https://github.com/cloudflare/oxlint-config) by Cloudflare is the source of our approach to type safety and adoption.
- [`@callstack/eslint-config`](https://github.com/callstack/eslint-config-callstack) is the predecessor of these presets.

The presets also use rules from [`oxlint-plugin-no-excuses`](https://github.com/mdjastrzebski/oxlint-plugin-no-excuses), [`oxlint-plugin-react-doctor`](https://www.npmjs.com/package/oxlint-plugin-react-doctor), [`oxlint-plugin-react-native`](https://www.npmjs.com/package/oxlint-plugin-react-native), [`eslint-plugin-react-native-a11y`](https://www.npmjs.com/package/eslint-plugin-react-native-a11y) and [`eslint-plugin-no-only-tests`](https://www.npmjs.com/package/eslint-plugin-no-only-tests).

## Contributing

See [CONTRIBUTING.md](https://github.com/callstack/oxlint-preset/blob/main/CONTRIBUTING.md).

## License

[MIT](LICENSE)
