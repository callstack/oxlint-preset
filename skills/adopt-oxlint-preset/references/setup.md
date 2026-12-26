# Setup

## Save the old rules

Do this before you install the preset. Save outside the repository:

- **ESLint:** `npx @oxlint/migrate eslint.config.mjs --type-aware --details --output-file <temp>/before.json`. It also names the rules that Oxlint does not have. Convert `.eslintrc` first with `npx @eslint/migrate-config <file>`.
- **Oxlint:** `npx oxlint --print-config > <temp>/before.json`, and a copy of the configuration file.

## Install the preset

1. Developers and CI need Node.js 22.18 or later to load `oxlint.config.ts`.
2. Install `@callstack/oxlint-preset`, `oxlint` and `tsrs` as development dependencies. If the package manager refuses new versions, ask the user once for all exact exceptions.
3. Remove an old Oxlint configuration, because Oxlint stops if it finds two.
4. Create `oxlint.config.ts`, or `oxlint.config.mts` if `package.json` does not have `"type": "module"`:

   ```ts
   import node from '@callstack/oxlint-preset/node';
   import { defineConfig } from 'oxlint';

   export default defineConfig({
     extends: [node],
     env: node.env,
   });
   ```

   Use `react` for the web, `react-native` for React Native and Expo, `nitro-ui` for NitroUI, and `node` for all others.

5. Copy the ignored paths to `ignorePatterns`. Add generated files, separate projects such as `examples`, and installed skills.
6. Keep only project-specific rules, such as `no-restricted-imports` or rules from a local plugin. Other old rules can make the preset weaker.
   - Set each kept rule to `error`. Warnings do not fail lint, and the baseline does not contain them.
   - If the preset also sets the rule, include its options, because yours replace them.
   - If Oxlint does not have the rule, try its plugin in `jsPlugins`. Else ask the user: remove the rule, or keep ESLint only for it.
   - Check that each kept rule reports a test violation.
7. Compare `npx oxlint --print-config` with `before.json`, also in `overrides`. Report the lost rules, but do not add them. A rule can have a new name, or TypeScript can replace it.
8. Set the `lint` script to `oxlint`, or to `oxlint && eslint <old paths>` if ESLint stays.

## Remove the old linter

- **ESLint:** first run `npx @oxlint/migrate eslint.config.mjs --replace-eslint-comments --output-file <temp>/unused.json`, so that `oxlint --fix` can remove unused disable comments. Restore files that the old lint did not read. If ESLint also ran Prettier, as `@callstack/eslint-config` does, add a format check. Then remove ESLint. If it stays, remove only its other rules and plugins, and check that its disable comments still work.
- **Oxlint:** keep `settings` and the options of `no-excuses/no-comments`. Remove the old preset, `oxlint-tsgolint`, and plugins that the preset includes.

## Before the baseline

- **Type errors:** repair real ones. If a file belongs to another `tsconfig` or needs build output, first build and run `tsc -p <its tsconfig>`. Only errors that `tsc` does not report are false. `no-unsafe-*` reports can be false for the same reason. If CI runs `tsc`, you can set `options: { typeCheck: false }`.
- **`Cannot check JSDoc`:** set [`entries` or `jsdoc`](https://github.com/callstack/oxlint-preset/blob/main/docs/comments.md), because it hides other JSDoc reports. An app with no public API always needs `jsdoc`.
