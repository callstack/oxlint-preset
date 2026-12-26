# Setup

## Save the old rules

Save the files outside the repository, for example in a temporary folder. Also save the list of rules that the ESLint command cannot convert, for the report. If the project has no linter, skip this section.

- **ESLint:** list its rules in Oxlint format. The command also names the rules that Oxlint does not have:

  ```sh
  npx @oxlint/migrate eslint.config.mjs --type-aware --details --output-file <temp-folder>/rules-before.json
  ```

  The command reads only a flat configuration. If the project has a `.eslintrc` file, first run `npx @eslint/migrate-config <file>`, which writes `eslint.config.mjs`. Install the packages that the new file imports, such as `@eslint/js`. Delete the file, and undo the changes of `package.json` and the lockfile, when you remove ESLint.

- **Oxlint:** save the rules, and copy the configuration file, because it can have the same name as the new one:

  ```sh
  npx oxlint --print-config > <temp-folder>/rules-before.json
  ```

## Install the preset

1. Check that developers and CI use Node.js 22.18 or later, because older versions cannot load `oxlint.config.ts`. If `engines` in `package.json` permits an older version, tell the user. Then choose the preset:

   | Project                                                                                         | Preset         |
   | ----------------------------------------------------------------------------------------------- | -------------- |
   | TypeScript or Node.js, or a React library that renders neither HTML nor React Native components | `node`         |
   | React on the web                                                                                | `react`        |
   | React Native or Expo, and libraries for them                                                    | `react-native` |
   | NitroUI                                                                                         | `nitro-ui`     |

2. Install `@callstack/oxlint-preset`, `oxlint` and `tsrs` as development dependencies. If the project pins an exact `oxlint` version of 1.99.0 or later, keep the pin. If the package manager refuses a package because it is too new, ask the user before you add an exception. It can name only one package at a time, so first find the other new packages in the dependencies of the preset: `npm view <package> time dependencies`. Ask for all of them together, and permit only the exact versions. If the user refuses, undo your changes and stop.
3. If the project uses Oxlint, remove its old configuration file. Oxlint stops if a folder has both `.oxlintrc.json` and `oxlint.config.ts`, and a JSON configuration cannot extend the preset.
4. Create `oxlint.config.ts`. If `package.json` does not have `"type": "module"`, name it `oxlint.config.mts`, because Node.js prints a warning for the other name:

   ```ts
   import node from '@callstack/oxlint-preset/node';
   import { defineConfig } from 'oxlint';

   export default defineConfig({
     extends: [node],
     env: node.env,
   });
   ```

5. Do the section for the starting point: [No linter](#no-linter), [ESLint](#eslint) or [Other Oxlint rules](#other-oxlint-rules).
6. If you saved the old rules, run `npx oxlint --print-config > <temp-folder>/rules-after.json`. Then compare them with [compare-rules.mjs](../scripts/compare-rules.mjs): `node <skill-dir>/scripts/compare-rules.mjs <temp-folder>/rules-before.json <temp-folder>/rules-after.json`. Run it from the lint folder, because it compares the rules of each file that Git tracks there, and gives the number of files for each change. A lost rule can have a replacement with another name, such as `react-doctor/rn-no-raw-text` for `react-native/no-raw-text`. The script does not compare files that do not exist yet. If the new overrides turn off a rule for a folder or a file type that the project does not have, read them. It skips the files in `ignorePatterns`, and names the files that only the new patterns remove from lint. It reads patterns as ESLint does. Oxlint does not support groups such as `?(x)`, so the script can list a rule that an old Oxlint configuration did not run. A rule that is off in TypeScript files because the compiler does the same check is not a loss. Except for the rules that are specific to the project, do not add lost rules or make weaker rules strict again. Put them in the report, and recommend the ones that the project needs.
7. Set the `lint` script in the `package.json` of the lint folder to `oxlint`. If the old script had a path, such as `eslint src`, compare the files that lint now reads. Add generated files, vendored files such as `.yarn/`, and separate projects such as `examples`, to `ignorePatterns`. Also add the folders of installed skills, such as `.claude/skills/` and `.agents/skills/`, there and to the ignored files of the formatter. Run lint in CI for every pull request. The baseline and `check-baseline.mjs` do not find new reports without it.

## No linter

Check that `.gitignore` contains `node_modules` and the build folders, because Oxlint uses it to skip files.

## ESLint

1. Copy the ignored paths to `ignorePatterns`. Do not convert general rules, because the preset replaces them. Keep the rules that are specific to the project, such as `no-restricted-imports`, `no-restricted-syntax`, or rules from a local plugin:
   - **Oxlint has the rule:** copy it from `rules-before.json` to `oxlint.config.ts`, with its options and its `files`. If the preset also sets the rule, add the old options to the options of the preset, because your options replace them.
   - **Oxlint does not have the rule:** tell the user what the rule protects, and ask if you can remove it. If it comes from a plugin, first try to run the plugin with `jsPlugins`. If the user wants to keep the rule, keep ESLint with only these rules. Do not remove ESLint before the user answers.

   Show that each rule that you kept still reports a violation. Then undo the violation.

2. While ESLint is still installed, change the `eslint-disable` comments, so that `oxlint --fix` can remove the unused ones:

   ```sh
   npx @oxlint/migrate eslint.config.mjs --replace-eslint-comments --output-file <temp-folder>/unused.json
   ```

   The command also changes files that the old lint script did not read, such as separate projects in `examples`. Restore those files.

3. Check if ESLint also formats the code. `@callstack/eslint-config` runs Prettier as a rule. If the project uses it, add a `prettier --check` or `oxfmt --check` command.
4. Change Git hooks and editor settings to Oxlint. Then remove ESLint, its plugins, its configuration, its cache file, and its entries in `resolutions` or `overrides`.

## Other Oxlint rules

1. Copy `ignorePatterns`, `settings`, rules that are specific to the project, such as `no-restricted-imports`, and the options of `no-excuses/no-comments` from the old configuration. If the comment rule has `entries` and no `jsdoc`, add `jsdoc: 'public'`. Leave out all other `rules` and `overrides`, because they replace the values of the preset and can make it weaker.
2. Remove the other preset, `oxlint-tsgolint` (`tsrs` replaces it), and direct dependencies on plugins that the preset includes, such as `oxlint-plugin-no-excuses`.

## Reports outside the baseline

- **Unused disable comments:** `oxlint --fix` removes most unused `oxlint-disable` comments. Remove the others by hand, also `eslint-disable` comments that remain. If a comment names several rules, remove only the unused names.
- **Type errors,** such as `typescript(TS2304)`: repair real errors. They are false if a file belongs to another `tsconfig`, or if it imports build output that does not exist. If CI already runs `tsc`, and lint reports false type errors, set `options: { typeCheck: false }`.
- **Files that need build output or another `tsconfig`:** rules that use types can still give false reports there, such as `no-unsafe-call`. Add files that only re-export build output to `ignorePatterns`. For other files, tell the user in the report, and do not repair these reports.
- **`Cannot check JSDoc`:** set `entries` or `jsdoc` for [`no-excuses/no-comments`](https://github.com/mdjastrzebski/oxlint-plugin-no-excuses#entries). Do not record this report in the baseline, because it hides the other JSDoc reports of the file.

## The comment question

If the project already uses `no-excuses/no-comments`, keep its options and do not ask. Say so in the report.

Else run `npx oxlint`, count the reports of the rule, and ask the user. Replace N, say how many of the N are disable comments without a reason, and use only the last sentence that fits:

> The preset has a rule against most comments, `no-excuses/no-comments`. It gives N reports here. Do you want it?
>
> I recommend it for code that agents write. Agents often add a comment to explain unclear code. Without it, they must make the code clear. Comments also become wrong when the code changes, and agents trust them.
>
> The rule permits JSDoc on exported items, directives with a reason, license headers, and comments that start with `External fact:` or `Ref:`, such as `Ref: #12`. The cost: it also reports useful comments that do not have this form.
>
> _With a baseline:_ Your old comments can stay, so the rule applies only to new ones.
>
> _Without a baseline:_ I will replace these comments now, and keep the constraints that they explain.

- **Yes:** change nothing.
- **Yes, with other JSDoc rules:** set the [`jsdoc` option](https://github.com/callstack/oxlint-preset#comments).
- **No:** set `'no-excuses/no-comments': 'off'` in `rules`, and write the reason in the commit message.
