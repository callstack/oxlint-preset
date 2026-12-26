# @callstack/oxlint-preset

**Strict Oxlint presets for code that agents write.**

This is the spiritual successor to [`@callstack/eslint-config`](https://github.com/callstack/eslint-config-callstack), for the era of agentic coding. It is built on the rules of [`@nkzw/oxlint-config`](https://github.com/nkzw-tech/oxlint-config), with stricter type safety, size limits, a comment rule, and presets for React Native and NitroUI.

Agents write code fast, and they repeat the same mistakes: type assertions, effects for derived state, comments that excuse unclear code. These [Oxlint](https://oxc.rs/docs/guide/usage/linter) presets report such mistakes as errors, so that the agent can repair them before you review the code.

```tsx
export function CartTotal({ items }: { items: Item[] }) {
  const [total, setTotal] = useState(0);

  // Update the total when the items change
  useEffect(() => {
    setTotal(items.reduce((sum, item) => sum + item.price, 0));
  }, [items]);

  return <p>{total}</p>;
}
```

The `react` preset reports the comment and the effect (messages shortened):

```text
error no-excuses(no-comments): Comment not allowed. Make the code clear without it: rename, extract a function, add a type or add a test.
error react(set-state-in-effect): Calling setState synchronously within an effect can trigger cascading renders
error react-doctor(no-derived-state): Storing "total" in state when you can derive it from other values costs an extra render.
```

## Choose a preset

| Preset         | Use it for                                    | Active rules |
| -------------- | --------------------------------------------- | ------------ |
| `node`         | TypeScript and Node.js                        | 206          |
| `react`        | React on the web                              | 265          |
| `nitro-ui`     | NitroUI apps, without rules for HTML          | 254          |
| `react-native` | React Native and Expo, without rules for HTML | 270          |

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

The `nitro-ui` preset adds rules for mistakes that TypeScript does not find:

| Mistake                                              | Rule                                       |
| ---------------------------------------------------- | ------------------------------------------ |
| Text or a numeric `0` outside `Text` crashes the app | `rn-no-raw-text`, `rn-no-falsy-and-render` |
| An animation never starts                            | `nitro-ui/no-unstarted-animation`          |
| A listener is never removed                          | `nitro-ui/no-lost-subscription`            |
| `0xff0000` is not red, because the order is RGBA     | `nitro-ui/no-short-hex-color`              |
| `process.env` gives `undefined`                      | `nitro-ui/no-dynamic-public-env`           |
| An SF Symbol crashes on Android                      | `nitro-ui/no-ios-symbol-on-android`        |
| Code imports a React Native package                  | `no-restricted-imports`                    |

Some type rules are off in tests, but `any` and calls of untyped values are errors there too. [Rule choices](docs/rule-choices.md) explains which rules are off, and why.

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

[`no-excuses/no-comments`](https://github.com/mdjastrzebski/oxlint-plugin-no-excuses) is on by default in all presets, also in tests. It reports comments, but it permits:

- JSDoc on your public API: the items that your entrypoints export.
- Directives with a reason, such as `// @ts-expect-error: the types are wrong`.
- Facts from outside your code, such as `// External fact: Safari drops the first frame after resume.`
- References to an issue, a specification or another source, such as `// Ref: #12 Remove this check after the fix.` A comment with a link but without a template is reported.
- License headers.

The rule finds the entrypoints in `exports` (or `main`) of the nearest `package.json`. If it cannot find source files there, it reports `Cannot check JSDoc` in each file with JSDoc that it must check. Then set the rule in your configuration:

- **Library that exports build output, such as `dist`:** set `entries` to the source entrypoints.
- **App with no public API:** set `jsdoc` to `exported` or `none`. If `main` is a source file, such as `index.ts`, the rule uses it as the entrypoint. It then reports `JSDoc not allowed here`, not `Cannot check JSDoc`.
- **Monorepo:** if an entrypoint re-exports a workspace package whose `exports` point to build output, add the source entrypoint of each package to `entries`, for example `packages/*/src/index.ts`. Without it, the rule can report JSDoc that is public.

For example, for a library that exports build output:

```ts
rules: {
  'no-excuses/no-comments': ['error', { jsdoc: 'public', entries: ['src/index.ts'] }],
},
```

| Goal                                          | Value of `no-excuses/no-comments`                           |
| --------------------------------------------- | ----------------------------------------------------------- |
| Permit JSDoc only on the public API (default) | `['error', { jsdoc: 'public' }]`                            |
| The same, with explicit entrypoints           | `['error', { jsdoc: 'public', entries: ['src/index.ts'] }]` |
| Permit JSDoc on all exports                   | `['error', { jsdoc: 'exported' }]`                          |
| Permit all JSDoc                              | `['error', { jsdoc: 'all' }]`                               |
| Permit no JSDoc                               | `['error', { jsdoc: 'none' }]`                              |
| Turn the rule off                             | `'off'`                                                     |

The plugin has [more options](https://github.com/mdjastrzebski/oxlint-plugin-no-excuses#options), for example for directives and for your own comment templates. If your project has many old comments, follow its [adoption guide](https://github.com/mdjastrzebski/oxlint-plugin-no-excuses/blob/main/docs/adoption.md).

To turn the rule off only in tests, use `overrides`:

```ts
overrides: [
  { files: ['**/*.test.{ts,tsx}'], rules: { 'no-excuses/no-comments': 'off' } },
],
```

### Console

`no-console` finds debug output that an agent forgets to remove. If your project must write to the console, put the calls in one logger, and give a reason there:

```ts
// src/logger.ts
export const logger = {
  warn: (message: string) => {
    // oxlint-disable-next-line no-console -- the logger is the only place that writes to the console
    console.warn(message);
  },
};
```

## Add a preset to existing code

Expect many reports at first. You do not have to repair them all at once. Record them in a baseline, so that lint fails only when a file gets more reports of a rule. Then repair the old reports in small pull requests.

This repository has a skill that does this work with your agent:

```sh
npx skills add callstack/oxlint-preset
```

[Adopt a preset in an existing project](docs/adoption.md) explains what to expect, what to decide and what to review.

## Known limits

- The rules for React Native styles and `rn-no-dimensions-get` do not run on plain `.ts` files, except `*styles.ts`. This keeps large repositories fast.
- `rn-no-legacy-shadow-styles` needs React Native 0.76 or later with the New Architecture. Turn it off for older versions.
- `rn-reanimated-4-no-removed-api` needs Reanimated 4. Turn it off for Reanimated 3. The [compatibility table](https://docs.swmansion.com/react-native-reanimated/docs/guides/compatibility/) shows which React Native versions work with Reanimated 4.
- The mobile presets report `Buffer`, `__dirname`, `__filename`, `document`, `localStorage` and `sessionStorage`, except in tests, `*.config.*` and `scripts` folders. In `*.web.*` files, browser globals are permitted. In a repository that also has Node.js packages, use the `node` preset for them.
- The `nitro-ui/*` rules, except `no-dynamic-public-env`, run only in files that import a `nitro-ui-*` package. They do not see a file that contains only colors, or a file that gets NitroUI components only from your own modules.
- `void save()` satisfies the promise rules, but it does not handle an error. Write `save().catch(reportError)` if the error is important.
- `has-valid-accessibility-role` does not know some newer roles, such as `grid`. Add a disable line for them.
- npm also installs ESLint, because two plugins name it as a peer dependency. The presets do not run it.
- `react/refs` reports the builder API of `react-native-gesture-handler`.
- The automatic fixes of `prefer-string-replace-all` and `prefer-object-has-own` need `lib` ES2022 or later in `tsconfig.json`. If your `lib` is older, turn these rules off before you run `oxlint --fix`.
- Oxlint has no `import/no-extraneous-dependencies` rule, which the Callstack ESLint preset uses.
- Oxlint JS plugins are in alpha, so a new Oxlint version can break a plugin.

## Credits

These presets use the work of other teams:

- [`@nkzw/oxlint-config`](https://github.com/nkzw-tech/oxlint-config) by Christoph Nakazawa is the foundation of these presets. We keep most of its rules and its principle "Error, Never Warn", and we use its custom `quality/*` rules directly. We maintain our own list, so its updates do not change your rules. [Rule choices](docs/rule-choices.md#rules-from-nkzw) explains what we changed.
- [`@cloudflare/oxlint-config`](https://github.com/cloudflare/oxlint-config) by Cloudflare is the source of our approach to type safety and to adoption one rule at a time.
- [`@callstack/eslint-config`](https://github.com/callstack/eslint-config-callstack) is the predecessor of these presets. Many React Native choices come from it.

The presets also use rules from [`oxlint-plugin-no-excuses`](https://github.com/mdjastrzebski/oxlint-plugin-no-excuses), [`oxlint-plugin-react-doctor`](https://www.npmjs.com/package/oxlint-plugin-react-doctor), [`oxlint-plugin-react-native`](https://www.npmjs.com/package/oxlint-plugin-react-native), [`eslint-plugin-react-native-a11y`](https://www.npmjs.com/package/eslint-plugin-react-native-a11y) and [`eslint-plugin-no-only-tests`](https://www.npmjs.com/package/eslint-plugin-no-only-tests).

## Development

```sh
pnpm install
pnpm format
pnpm validate
```

`pnpm validate` runs all checks: format, lint, type check and tests. `pnpm lint` uses the `node` preset on this repository. To change the rule list, read [Rule choices](docs/rule-choices.md).

## License

[MIT](LICENSE)
