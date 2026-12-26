# Rule choices

The rule list of the presets is explicit, so an update of another preset cannot change it. This page explains the choices for people who use or maintain the presets.

## Rules that are off

We tested the presets on Callstack code, and turned off the rules that gave false reports or bad repairs.

| Rule                            | Reason                                                                                                                                                                                                    |
| ------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `no-unnecessary-condition`      | TypeScript does not see that a callback changes a variable. In React Native Testing Library, the rule reports `while (!finished)` in `waitFor`. A "repair" can break the code.                            |
| `prefer-at`                     | Its automatic fix changes `items[items.length - 1]` to `items.at(-1)`. This adds `undefined` to the type if `noUncheckedIndexedAccess` is off. It also needs `lib` ES2022. Both can break the type check. |
| `require-await`                 | An agent can add a useless `await` to satisfy it. If the agent removes `async` instead, a rejected promise becomes an immediate throw.                                                                    |
| `no-invalid-void-type`          | It reports `Promise.withResolvers<void>()`, which is correct. No option permits it. This was about two of three reports on agent-device.                                                                  |
| `has-valid-accessibility-state` | It fails with an error if `accessibilityState` contains a spread, such as `{ ...state, disabled }`. TypeScript checks the keys and values.                                                                |
| `import/no-namespace`           | React Native Testing Library uses `import * as React`, and agent-device turned the rule off.                                                                                                              |
| `react-native/no-inline-styles` | It is a warning in the Callstack ESLint preset, and these presets have no warnings. Colour literals are an error.                                                                                         |

In tests, the rules for unsafe use of `any` values (except calls), type assertions, non-null assertions, unbound methods, class instances, file size, accessibility, colour literals, raw text, React Compiler and effects are off.

`no-unsafe-member-access` is off in tests, because it reports normal assertions such as `expect(onPress.mock.calls[0][0])`. If the value is wrong, the test usually fails.

We also tested these rules, and did not add them:

| Rule                                                         | Reason                                                                                                     |
| ------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------- |
| `strict-boolean-expressions`                                 | It gives 5,067 reports on agent-device.                                                                    |
| `no-confusing-void-expression`                               | It gives 1,225 reports on Jellify, mostly for short event handlers.                                        |
| `no-template-curly-in-string`                                | Reports on agent-device are false: the text is a script template.                                          |
| `no-unmodified-loop-condition`                               | It reports the correct loop `while (!finished)` in React Native Testing Library.                           |
| `no-promise-executor-return`                                 | It reports `new Promise((resolve) => setTimeout(resolve, 10))`, which is harmless.                         |
| `no-redeclare` in TypeScript files                           | It reports a constant and a type with the same name. TypeScript finds the other cases, and `no-var` is on. |
| `ignoreVoid: false` for `no-floating-promises`               | `void` shows that a promise is not awaited on purpose. Without it, agent-device has 238 more reports.      |
| `allowThrowingAny: false` for `prefer-promise-reject-errors` | It reports `reject(signal.reason)`, which is correct.                                                      |

## Overloads

`unified-signatures` asks you to join overloads that differ in one parameter. If you keep overloads apart on purpose, for example to mark only one as `@deprecated`, add a disable line with a reason.

## Console

`no-console` finds debug output that an agent forgets to remove. If your project must write to the console, put the calls in one logger, and add a disable line with a reason there.

## Why JSDoc is permitted only on the public API

`no-excuses/no-comments` uses `jsdoc: 'public'`. People and agents need JSDoc to use a public API. On an internal export, JSDoc is a comment like all others, and with `jsdoc: 'exported'` an agent can export an item only to keep its text.

The cost is that some projects need configuration. Applications have no public API, and many libraries export build output. The rule then reports `Cannot check JSDoc` and does not guess. If the `main` of an app is a source file, such as `index.ts`, the rule uses it as the entrypoint and reports `JSDoc not allowed here`. Set `entries`, or set `jsdoc` to `exported` or `none`.

## NitroUI rules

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

The `nitro-ui` preset uses the React rules, but not the HTML rules of `react`. The `nitro-ui/*` rules are in this package, in `src/nitro-ui-plugin.ts`. Each rule comes from the [NitroUI documentation](https://github.com/margelo/nitro-ui/tree/main/docs/content/docs) or source code.

- `no-lost-subscription` permits `addOnClosedListener`, because the documentation uses it without cleanup for a window.
- The rules use names and imports, not types. A report can thus be false. If it is, add a disable line with a reason.
- `no-lost-subscription` and `no-unstarted-animation` ignore objects that come from other imports, such as an analytics package. They can report an object of your own that has a method with the same name.
- `no-short-hex-color` looks for colors in JSX attributes, and in variables that a JSX attribute uses. If one property of a `styles` object is used, the rule checks all its colors.
- `no-ios-symbol-on-android` is off in `.ios.*` files.
- `no-restricted-imports` has an explicit list. Some packages with a `react-native-` name support NitroUI, such as `react-native-quick-crypto`. `@react-navigation/core` also works.

If you set `no-restricted-imports` in your project, your value replaces this list.

We did not add these rules:

| Idea                                   | Reason                                                                |
| -------------------------------------- | --------------------------------------------------------------------- |
| `useMemo` around gesture recognizers   | It is not necessary with React Compiler, which some NitroUI apps use. |
| `iosRenderer="core-text"` for one line | It uses more memory, and NitroUI shows a warning in development.      |
| `recyclingKey` on images in a `List`   | A lint rule cannot see reliably that a component is in a list row.    |
| `crypto` without a package             | The NitroUI bundler reports it.                                       |

## Move from the Callstack ESLint preset

Old `eslint-disable` comments for rules that no longer run, such as `promise/*`, are reported as unused. Remove them. Flow and formatting rules are not included.

These rules from the Callstack ESLint preset or from `typescript-eslint` strict have a counterpart:

| Old rule                         | What finds the problem now                                                                            |
| -------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `promise/catch-or-return`        | `typescript/no-floating-promises`. It uses types, so it also finds calls without `.then()`.           |
| `promise/no-return-wrap`         | `unicorn/no-useless-promise-resolve-reject`.                                                          |
| `react/react-in-jsx-scope`       | TypeScript, if your `jsx` setting needs the import. The rule itself is wrong for the new JSX runtime. |
| `react/no-unescaped-entities`    | TypeScript reports `>` and `}` in text. Quotes are safe. The `react` preset has the rule.             |
| `typescript/no-extraneous-class` | `unicorn/no-static-only-class`. The old rule also reports empty classes, which are common in mocks.   |

These rules have no full counterpart, and we left them out on purpose. `require-await` and `no-invalid-void-type` are [above](#rules-that-are-off).

| Old rule                                                 | Reason                                                                                  |
| -------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| `promise/always-return`                                  | It reports normal side effects in `.then()`.                                            |
| `promise/param-names`                                    | It reports clear names, such as `new Promise((_, reject) => …)`.                        |
| `promise/no-nesting`, `promise/prefer-await-to-then`     | Style only.                                                                             |
| `promise/no-promise-in-callback`                         | It uses names, not types. `no-floating-promises` finds promises without error handling. |
| `react/no-multi-comp`                                    | The old option checked only class components.                                           |
| `react/no-unknown-property`, `react/jsx-no-target-blank` | They are for HTML. The `react` preset has them.                                         |
| `typescript/no-dynamic-delete`                           | It reports correct code, such as `delete process.env[name]`.                            |
| `typescript/prefer-literal-enum-member`                  | It gives no reports on React Native Testing Library, Jellify and agent-device.          |

## Rules from nkzw

Most rules come from `@nkzw/oxlint-config`. We dropped a small number of them:

- Style rules, such as `curly` and `typescript/array-type`.
- Rules that ask for features that not all runtimes or `lib` settings have, such as `unicorn/prefer-structured-clone`.
- Rules that agent-device or Cloudflare turned off, such as `@nkzw/no-instanceof`.

[`src/rejected.ts`](../src/rejected.ts) has the full list, with a reason for each rule.

## Review new nkzw rules

`@nkzw/oxlint-config` is pinned, and the presets use only its `quality/*` rules. After you update it, run:

```sh
pnpm upstream
```

The script lists the nkzw rules that have no decision. Add each rule to a preset, or to `src/rejected.ts` with a reason.

## Next

- [Choose a preset](../README.md#choose-a-preset)
- [Add a preset to existing code](../README.md#add-a-preset-to-existing-code)
