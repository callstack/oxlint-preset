# Adopt a preset in an existing project

A strict preset reports many problems in existing code. In React Native Testing Library, the `react-native` preset gives 570 reports in 110 files. You do not have to repair them all before you start.

The recommended method has two parts:

- **New code follows all rules from the first day.** You record the old reports in a baseline, and lint fails only for new ones. This matters for agents, because they copy the code around them and act on each error.
- **Old code improves in small steps.** Each pull request repairs one rule, so that you can review it.

Do not turn on only a part of the rules at first. Until you turn on the rest, agents add more code that you must repair later.

## 1. Install the preset

Start with the section that describes your project. Then run `npx oxlint`, and continue with [step 2](#2-apply-the-automatic-fixes).

### You have no linter

Follow [Get started](../README.md#get-started). Make sure that `.gitignore` contains `node_modules` and your build folders, because Oxlint uses it to skip files.

If you have only a few reports, repair them now. You do not need a baseline.

### You use ESLint

1. Follow [Get started](../README.md#get-started). Do not convert your ESLint rules, because the preset replaces them.
2. Copy your ignored paths to `ignorePatterns` in `oxlint.config.ts`.
3. Find the rules that you lose. This command writes your ESLint rules in Oxlint format to a separate file, and lists the rules that Oxlint does not have:

   ```sh
   npx @oxlint/migrate eslint.config.mjs --type-aware --details --output-file eslint-rules.json
   ```

   Compare the file with the output of `npx oxlint --print-config`. Add a missing rule to `rules` only if your project needs it. [Rule choices](rule-choices.md) explains why some rules are off. Then delete `eslint-rules.json`.

4. Check if ESLint also formats your code. `@callstack/eslint-config` runs Prettier as a rule. If you use it, add a separate `prettier --check` or `oxfmt --check` command.
5. Change the `lint` script, CI, Git hooks and editor settings to Oxlint. Then remove ESLint, its plugins and its configuration.

Your `eslint-disable` comments continue to work, also with names such as `@typescript-eslint/no-explicit-any`.

### You use Oxlint with other rules

1. Save your current rules for a comparison: `npx oxlint --print-config > rules-before.json`.
2. Replace `.oxlintrc.json` with `oxlint.config.ts`. A JSON configuration cannot extend these presets, and Oxlint stops if a folder has both files.
3. Extend only the Callstack preset, and remove the other one.
4. Keep `ignorePatterns`, `settings`, and rules that are specific to your project, such as `no-restricted-imports`.
5. Remove all other `rules` and `overrides`. Your values replace the values of the preset, so an old `warn` or a weaker option makes the preset weaker.
6. Compare `npx oxlint --print-config` with `rules-before.json`. Add a lost rule again only if your project needs it.

For example, `test-renderer` had 139 active rules of its own, and the `node` preset has all but 12 of them.

## 2. Apply the automatic fixes

Run `npx oxlint --fix`, then your formatter, type check and tests. Commit the result as a separate pull request, so that the reviewer sees only mechanical changes.

If `lib` in your `tsconfig.json` is older than ES2022, first read the note about automatic fixes in [Known limits](../README.md#known-limits). Do not use `--fix-suggestions` or `--fix-dangerously` for this step, because they can change what the code does.

## 3. Repair what a baseline cannot hold

A baseline records rules only. Two types of reports stay, and you must repair them first:

- **Unused disable comments**, such as `Unused eslint-disable directive`. Remove these comments. They are common after a move from ESLint.
- **Type errors**, such as `typescript(TS2304)`. The presets also run the type check. If a file belongs to another `tsconfig`, such as a separate one for tests, the report can be false. If you already run `tsc` in CI, you can turn this check off:

  ```ts
  export default defineConfig({
    extends: [reactNative],
    env: reactNative.env,
    options: { typeCheck: false },
  });
  ```

## 4. Record the baseline

```sh
npx oxlint --suppress-all
npx oxlint
```

The first command writes `oxlint-suppressions.json`, with the number of reports for each file and rule. The second command must pass. Commit the file.

From now on:

| Event                                       | Result                                                                                                |
| ------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| A file gets one more report of a rule       | Lint fails, and shows all reports of this rule in the file.                                           |
| You repair an old report                    | Lint fails until you run `npx oxlint --prune-suppressions`. Commit the smaller file.                  |
| You rename a file                           | Lint fails, because the baseline has the old path. Run `--suppress-all`, then `--prune-suppressions`. |
| An old report is replaced by a new one      | Lint passes, because the baseline contains only numbers.                                              |
| You update the preset, and it has new rules | Lint fails. Repair the reports, or run `--suppress-all` in the pull request of the update.            |

Always run Oxlint from the folder that contains the baseline. Oxlint does not find the file from other folders.

> [!NOTE]
> Oxlint 1.99 supports these commands, but `oxlint --help` does not list them, and [the Oxlint team plans to stabilize and document them](https://github.com/oxc-project/oxc/issues/28275). If you do not want to depend on them, use the [method without a baseline](#without-a-baseline).

## 5. Protect the baseline from agents

When a new report appears, Oxlint prints this advice:

```text
Run `oxlint --suppress-all` to update the suppressions file.
```

An agent can follow it, and hide its own mistakes. Tell your agents not to do this. Add these lines to `AGENTS.md` or `CLAUDE.md`:

```md
## Lint

- Run `npx oxlint` from the repository root before you finish a task. Repair all reports.
- Do not run `oxlint --suppress-all`, although Oxlint suggests it. Do not add entries to `oxlint-suppressions.json`.
- After you repair old reports, run `npx oxlint --prune-suppressions`.
- Do not turn off rules, and do not add disable comments. If a rule is wrong for the code, stop and explain why.
- Do not delete a comment only to pass lint. First move its information to a name, a type or a test. If this is not possible, ask.
```

Instructions are not a guarantee, so also check this in CI. This script fails if the number of reports of a rule increases:

```js
// scripts/check-baseline.mjs
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';

const file = 'oxlint-suppressions.json';
const base = process.argv[2] ?? 'origin/main';

function countByRule(json) {
  const totals = {};
  for (const rules of Object.values(JSON.parse(json))) {
    for (const [rule, { count }] of Object.entries(rules)) {
      totals[rule] = (totals[rule] ?? 0) + count;
    }
  }
  return totals;
}

const before = countByRule(execFileSync('git', ['show', `${base}:${file}`], { encoding: 'utf8' }));
const after = countByRule(existsSync(file) ? readFileSync(file, 'utf8') : '{}');
const grown = Object.keys(after).filter((rule) => after[rule] > (before[rule] ?? 0));

if (grown.length > 0) {
  throw new Error(`The baseline grew for: ${grown.join(', ')}. Repair the code instead.`);
}
```

Add the script after the baseline is on `main`, and run it only for pull requests. CI must fetch `main` first, for example with `git fetch --depth=1 origin main`. A preset update that adds rules needs an exception from a reviewer. Reviewers must also look at changes to `oxlint.config.ts` and new disable comments.

## 6. Repair one rule at a time

Use one pull request for each rule. If a rule has many reports, use one pull request for each folder.

1. Remove the rule from the baseline, so that lint reports it again. For example, for `eqeqeq`:

   ```sh
   node -e '
   const fs = require("node:fs");
   const file = "oxlint-suppressions.json";
   const baseline = JSON.parse(fs.readFileSync(file, "utf8"));
   for (const rules of Object.values(baseline)) delete rules[process.argv[1]];
   fs.writeFileSync(file, JSON.stringify(baseline, null, 2) + "\n");
   ' eqeqeq
   ```

2. Repair the reports until `npx oxlint` passes. Run the tests.
3. Run `npx oxlint --prune-suppressions`, because a repair can also remove reports of other rules.

Start with the rules that find real bugs:

| Order | Rules               | Examples                                                              | Review                                                                               |
| ----- | ------------------- | --------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| 1     | Bugs                | `no-floating-promises`, `await-thenable`, `eqeqeq`                    | Check the behavior. A repair can change it.                                          |
| 2     | React and effects   | `set-state-in-effect`, `no-derived-state`                             | Test the screen.                                                                     |
| 3     | Types               | `no-explicit-any`, `no-unsafe-*`, `quality/no-unsafe-dictionary-type` | Look for a real type, not a new assertion.                                           |
| 4     | Small style rules   | `prefer-node-protocol`, `catch-error-name`                            | Quick.                                                                               |
| 5     | Size and complexity | `max-lines`, `complexity`, `max-params`                               | Repair them when you change the file for another reason.                             |
| 6     | Comments            | `no-excuses/no-comments`                                              | Read each deleted comment. Some explain a real constraint, and an agent can lose it. |

You do not have to reach zero. The baseline already protects new code, so stop when a repair costs more than it gives.

If the repairs of a rule make your code worse, [turn the rule off](../README.md#change-a-rule) and write the reason in the commit message.

## Without a baseline

1. Add the preset, and turn off each rule that fails. Commit this as a passing change.
2. Turn on one rule, repair its reports, and commit. Repeat this for each rule, in the order of [step 6](#6-repair-one-rule-at-a-time).

This method uses only documented features of Oxlint. Its disadvantage is that agents can break a rule in new code until you turn the rule on.

## Let an agent do it

Give this prompt to your agent, in a clean branch:

```text
Adopt @callstack/oxlint-preset in this repository. Follow
https://github.com/callstack/oxlint-preset/blob/main/docs/adoption.md

Find out if the project has no linter, ESLint, or another Oxlint configuration,
and choose the preset that fits the stack. Do steps 1 to 5, with one commit for
each step. Run the type check and the tests after step 2.

Do not start step 6. Do not turn off rules without my approval.
At the end, tell me:
- the rules that the project had before and does not have now
- the number of reports in the baseline for each rule
- the rules that you recommend to repair first, or to turn off, with reasons
```

Then ask for one rule at a time: "Do step 6 of the adoption guide for `no-floating-promises`."
