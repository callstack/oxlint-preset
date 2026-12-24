# Rule choices

The rule list of the presets is explicit, so an update of another preset cannot change it. This page explains the choices for people who use or maintain the presets.

## Rules that are off

We tested the presets on Callstack code, and turned off the rules that gave false reports or bad repairs.

| Rule                            | Reason                                                                                                                                                                                                    |
| ------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `no-unnecessary-condition`      | TypeScript does not see that a callback changes a variable. In React Native Testing Library, the rule reports `while (!finished)` in `waitFor`. A "repair" can break the code.                            |
| `prefer-at`                     | Its automatic fix changes `items[items.length - 1]` to `items.at(-1)`. This adds `undefined` to the type if `noUncheckedIndexedAccess` is off. It also needs `lib` ES2022. Both can break the type check. |
| `require-await`                 | An agent can add a useless `await` to satisfy it. If the agent removes `async` instead, a rejected promise becomes an immediate throw.                                                                    |
| `import/no-namespace`           | React Native Testing Library uses `import * as React`, and agent-device turned the rule off.                                                                                                              |
| `react-native/no-inline-styles` | It is a warning in the Callstack ESLint preset, and these presets have no warnings. Colour literals are an error.                                                                                         |

In tests, the rules for type escapes, unbound methods, class instances, file size, accessibility, colour literals, raw text, React Compiler and effects are off.

## Overloads

`unified-signatures` asks you to join overloads that differ in one parameter. If you keep overloads apart on purpose, for example to mark only one as `@deprecated`, add a disable line with a reason.

## Why JSDoc is permitted on all exports

`no-excuses/no-comments` can permit JSDoc only on the public API, with `jsdoc: 'public'`. This is not the default here. Applications have no public API, and many libraries export build output. The rule then cannot find the source files without `entries`.

## NitroUI rules

The `nitro-ui` preset uses the React rules, but not the HTML rules of `react`. The `nitro-ui/*` rules are in this package, in `src/nitro-ui-plugin.ts`. Each rule comes from the [NitroUI documentation](https://github.com/margelo/nitro-ui/tree/main/docs/content/docs) or source code.

- `no-lost-subscription` permits `addOnClosedListener`, because the documentation uses it without cleanup for a window.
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

## Review new nkzw rules

`@nkzw/oxlint-config` is pinned, and the presets use only its `quality/*` rules. After you update it, run:

```sh
pnpm upstream
```

The script lists the nkzw rules that have no decision. Add each rule to a preset, or to `src/rejected.ts` with a reason.

## Next

- [Choose a preset](../README.md#choose-a-preset)
- [Add a preset to existing code](../README.md#add-a-preset-to-existing-code)
