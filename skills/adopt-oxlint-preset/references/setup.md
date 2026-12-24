# Setup

## Choose the preset

| Project                                                        | Preset         |
| -------------------------------------------------------------- | -------------- |
| TypeScript or Node.js, or a React library that renders no HTML | `node`         |
| React on the web                                               | `react`        |
| React Native or Expo                                           | `react-native` |
| NitroUI                                                        | `nitro-ui`     |

Install `@callstack/oxlint-preset`, `oxlint` and `tsrs` as development dependencies. Create `oxlint.config.ts`:

```ts
import node from '@callstack/oxlint-preset/node';
import { defineConfig } from 'oxlint';

export default defineConfig({
  extends: [node],
  env: node.env,
});
```

Then do the section for the starting point, and [Lint in CI](#lint-in-ci).

## No linter

Check that `.gitignore` contains `node_modules` and the build folders, because Oxlint uses it to skip files.

## ESLint

1. Do not convert the ESLint rules, because the preset replaces them. Copy the ignored paths to `ignorePatterns`.
2. List the rules that the project loses:

   ```sh
   npx @oxlint/migrate eslint.config.mjs --type-aware --details --output-file eslint-rules.json
   ```

   Compare the file with `npx oxlint --print-config`, then delete it. Do not add lost rules. Put them in the report, and recommend the ones that the project needs.

3. Check if ESLint also formats the code. `@callstack/eslint-config` runs Prettier as a rule. If the project uses it, add a `prettier --check` or `oxfmt --check` command.
4. Change Git hooks and editor settings to Oxlint. Then remove ESLint, its plugins and its configuration.

Used `eslint-disable` comments continue to work, also with names such as `@typescript-eslint/no-explicit-any`.

## Other Oxlint rules

1. Save the current rules outside the repository: `npx oxlint --print-config > /tmp/rules-before.json`.
2. Replace `.oxlintrc.json` with `oxlint.config.ts`. A JSON configuration cannot extend the preset, and Oxlint stops if a folder has both files.
3. Remove the other preset, `oxlint-tsgolint` (`tsrs` replaces it), and direct dependencies on plugins that the preset includes, such as `oxlint-plugin-no-excuses`.
4. Keep `ignorePatterns`, `settings`, and rules that are specific to the project, such as `no-restricted-imports`. Remove all other `rules` and `overrides`, because they replace the values of the preset and can make it weaker.
5. Compare `npx oxlint --print-config` with the saved file. Put the lost rules in the report.

## Lint in CI

Set the `lint` script in `package.json` to `oxlint`, and run it in CI for every pull request. The baseline and `check-baseline.mjs` do not find new reports without it.

## The comment question

Ask the user this, with the number of reports:

> The preset has a rule against most comments, `no-excuses/no-comments`. It gives N reports here. Do you want it?
>
> I recommend it for code that agents write. Agents often add a comment to explain unclear code. Without it, they must make the code clear. Comments also become wrong when the code changes, and agents trust them.
>
> The rule permits JSDoc on exported items, directives with a reason, license headers, and comments with a link to an issue, a pull request or an RFC. The cost: it also reports comments that explain a real constraint. The baseline can keep your old comments, so the rule then applies only to new ones.

- **Yes:** change nothing.
- **Yes, with other JSDoc rules:** set the [`jsdoc` option](https://github.com/callstack/oxlint-preset#comments).
- **No:** set `'no-excuses/no-comments': 'off'` in `rules`, and write the reason in the commit message.
