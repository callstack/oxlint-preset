# Adopt a preset in an existing project

A strict preset reports many problems in existing code. You do not have to repair them all before you start.

We recommend this method:

- **Enable all rules immediately.** Record the existing reports in a baseline, so that lint detects an increase in the reports of a rule in a file. This matters for agents, because they copy the code around them and act on each error.
- **Improve old code in small steps.** Each pull request repairs one rule or one topic, so that you can review it.

> [!IMPORTANT]
> The baseline commands work in Oxlint 1.99, but they are not stable yet. `oxlint --help` does not list them, and [the Oxlint team plans to stabilize and document them](https://github.com/oxc-project/oxc/issues/28275). If your team needs stable tools, use the [method without a baseline](#without-a-baseline).

The work has three parts:

| Pull request | Steps                                                                                                            |
| ------------ | ---------------------------------------------------------------------------------------------------------------- |
| First        | [Steps 1 to 5](#1-install-the-preset), with one commit for each step that changes files. Lint passes at the end. |
| Second       | [Step 6](#6-check-the-baseline-in-ci), if you have a baseline, after the first merge.                            |
| Later        | [Step 7](#7-repair-old-reports-in-small-pull-requests), with one pull request for each rule or topic.            |

## 1. Install the preset

Start with the section that describes your project. Then do [Decide on the comment rule](#decide-on-the-comment-rule) and [Run lint in CI](#run-lint-in-ci), which apply to all projects.

The commands in this guide use `npx`. With another package manager, use its equivalent, such as `pnpm exec`, `yarn` or `bunx`.

For a React library that does not render HTML, such as a test renderer, use the `node` preset. The `react` preset adds rules for HTML, which can give false reports there.

### You have no linter

Follow [Get started](../README.md#get-started). Make sure that `.gitignore` contains `node_modules` and your build folders, because Oxlint uses it to skip files.

### You use ESLint

1. Follow [Get started](../README.md#get-started). Do not convert your ESLint rules, because the preset replaces them.
2. Copy your ignored paths to `ignorePatterns` in `oxlint.config.ts`.
3. Find the rules that you lose. This command writes your ESLint rules in Oxlint format to a separate file, and lists the rules that Oxlint does not have:

   ```sh
   npx @oxlint/migrate eslint.config.mjs --type-aware --details --output-file eslint-rules.json
   ```

   Compare the file with the output of `npx oxlint --print-config`. Add a missing rule to `rules` only if your project needs it. [Rule choices](rule-choices.md) explains why some rules are off. Then delete `eslint-rules.json`.

4. Check if ESLint also formats your code. `@callstack/eslint-config` runs Prettier as a rule. If you use it, add a separate `prettier --check` or `oxfmt --check` command.
5. Change Git hooks and editor settings to Oxlint. Then remove ESLint, its plugins and its configuration.

Your `eslint-disable` comments continue to work, also with names such as `@typescript-eslint/no-explicit-any`.

### You use Oxlint with other rules

1. Save your current rules for a comparison: `npx oxlint --print-config > rules-before.json`.
2. Replace `.oxlintrc.json` with `oxlint.config.ts`. A JSON configuration cannot extend these presets, and Oxlint stops if a folder has both files.
3. Extend only the Callstack preset, and remove the other one. Also remove `oxlint-tsgolint`, because `tsrs` replaces it, and direct dependencies on plugins that the preset includes, such as `oxlint-plugin-no-excuses`.
4. Keep `ignorePatterns`, `settings`, and rules that are specific to your project, such as `no-restricted-imports`.
5. Remove all other `rules` and `overrides`. Your values replace the values of the preset, so an old `warn` or a weaker option makes the preset weaker.
6. Compare `npx oxlint --print-config` with `rules-before.json`. Add a lost rule again only if your project needs it.

For example, `test-renderer` had 139 active rules of its own, and the `node` preset has all but 12 of them.

### Decide on the comment rule

All presets turn on [`no-excuses/no-comments`](../README.md#comments), which reports most comments. Some maintainers do not want this rule, so decide before you record the baseline. If an agent does the adoption, it must ask you.

We recommend the rule for code that agents write:

- Agents often add a comment to explain unclear code. Without the comment, they must make the code clear with a better name, a smaller function, a type or a test.
- Comments can become wrong when the code changes, and agents trust them. Lint and tests do not check them.
- Useful comments stay. The rule permits JSDoc on exported items, directives with a reason, license headers, and comments with a link to an issue, a pull request or an RFC.

The rule also has a cost. It reports comments that explain a real constraint, and often gives the most reports in existing code. With a baseline, you can keep the old comments and apply the rule only to new ones.

| Decision                  | What to do                                                                                    |
| ------------------------- | --------------------------------------------------------------------------------------------- |
| Use the rule              | Change nothing.                                                                               |
| Permit more or less JSDoc | Set the `jsdoc` option. [Comments](../README.md#comments) shows the values.                   |
| Do not use the rule       | Set `'no-excuses/no-comments': 'off'` in `rules`, and write the reason in the commit message. |

### Run lint in CI

1. Set the `lint` script in `package.json` to `oxlint`. If the project has an ESLint script, replace it.
2. Run this script in CI for every pull request.
3. Make it a required check in the branch protection of `main`, after the first pull request is merged.

All later steps depend on this check. The baseline only permits old reports, and the script in step 6 only compares numbers. Neither of them finds a new report without lint.

## 2. Apply the automatic fixes

Run `npx oxlint --fix`, then your formatter, type check and tests. Commit the result separately, so that the reviewer can see which changes are mechanical. Lint can still fail after this commit. It must pass after step 4.

If `lib` in your `tsconfig.json` is older than ES2022, first read the note about automatic fixes in [Known limits](../README.md#known-limits). Do not use `--fix-suggestions` or `--fix-dangerously` for this step, because they can change what the code does.

## 3. Repair what a baseline cannot hold

A baseline records rules only. Two types of reports stay, and you must repair them first:

- **Unused disable comments**, such as `Unused eslint-disable directive`. `oxlint --fix` removes unused `oxlint-disable` comments, but not unused `eslint-disable` comments. Remove those by hand. They are common after a move from ESLint.
- **Type errors**, such as `typescript(TS2304)`. The presets also run the type check. If a file belongs to another `tsconfig`, such as a separate one for tests, the report can be false. If you already run `tsc` in CI, you can turn this check off:

  ```ts
  export default defineConfig({
    extends: [reactNative],
    env: reactNative.env,
    options: { typeCheck: false },
  });
  ```

### If you have only a few reports

Repair them now. If `npx oxlint` then passes, you do not need a baseline:

- Skip steps 4, 6 and 7. Lint in CI is sufficient.
- In [step 5](#5-tell-agents-not-to-change-the-baseline), use only the first five lines.

## 4. Record the baseline

```sh
npx oxlint --suppress-all
npx oxlint
```

The first command writes `oxlint-suppressions.json`, with the number of reports for each file and rule. The second command must pass. Commit the file.

If you use a formatter such as `oxfmt` or Prettier, add `oxlint-suppressions.json` to its ignored files. Oxlint writes the file without a final newline, so the format check fails.

From now on:

| Event                                                              | Result                                                                                            |
| ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------- |
| A file gets one more report of a rule                              | Lint fails, and shows all reports of this rule in the file.                                       |
| You repair an old report                                           | Lint fails until you run `npx oxlint --prune-suppressions`. Commit the smaller file.              |
| You rename a file                                                  | Lint fails, because the baseline has the old path. Change the path in `oxlint-suppressions.json`. |
| A new report replaces an old one of the same rule in the same file | Lint passes, because the baseline contains only numbers. Only a review can find this.             |
| You update the preset, and it has new rules                        | Lint fails. Repair the reports, or run `--suppress-all` in the pull request of the update.        |

Always run Oxlint from the folder that contains the baseline. Oxlint does not find the file from other folders.

## 5. Tell agents not to change the baseline

When a new report appears, Oxlint prints this advice:

```text
Run `oxlint --suppress-all` to update the suppressions file.
```

An agent can follow it, and hide its own mistakes. Tell your agents not to do this. Add these lines to `AGENTS.md` or `CLAUDE.md`. Without a baseline, use only the first five:

```md
## Lint

- Before you finish a task, run `npx oxlint` from the repository root. Repair all new reports.
- Do not turn off rules without approval.
- Do not change what correct code does, or make it more complex, only to pass lint. Add `// oxlint-disable-next-line <rule> -- <reason>` instead. The reason must say why the code is correct.
- List each new disable comment, and each lint repair that changes runtime code, in the pull request description.
- Do not delete a comment only to pass lint. First move its information to a name, a type or a test. If this is not possible, ask.
- Do not run `oxlint --suppress-all`, although Oxlint suggests it. Do not add entries to `oxlint-suppressions.json`, and do not increase its numbers.
- If you repair old reports, run `npx oxlint --prune-suppressions`, then run `npx oxlint` again.
- If you rename a file, change its path in `oxlint-suppressions.json`.
```

## 6. Check the baseline in CI

Skip this step if you have no baseline.

Agents do not always obey instructions, so also check the baseline in CI. Do this in a second pull request, because the script compares the baseline with the one on `main`.

Save this script as `scripts/check-baseline.mjs`. It fails if the number of reports of a rule increases in a file. It follows files that Git sees as renamed.

```js
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';

const file = 'oxlint-suppressions.json';
const base = process.argv[2] ?? 'origin/main';

function git(...args) {
  return execFileSync('git', ['-c', 'core.quotePath=false', ...args], { encoding: 'utf8' });
}

const before = JSON.parse(git('show', [base, file].join(':./')));
const after = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {};

const oldPaths = new Map();
const renames = git('diff', '--name-status', '--relative', '--diff-filter=R', '-M', base);
for (const line of renames.split('\n')) {
  const [, oldPath, newPath] = line.split('\t');
  oldPaths.set(newPath, oldPath);
}

const increases = [];
for (const [path, rules] of Object.entries(after)) {
  const oldRules = before[oldPaths.get(path) ?? path] ?? {};
  for (const [rule, { count }] of Object.entries(rules)) {
    const oldCount = oldRules[rule]?.count ?? 0;
    if (count > oldCount) {
      increases.push([path, rule, 'from', oldCount, 'to', count].join(' '));
    }
  }
}

if (increases.length > 0) {
  throw new Error(`The baseline increased. Repair the code instead.\n${increases.join('\n')}`);
}
```

Run it for pull requests, in the folder that contains the baseline. In GitHub Actions:

```yaml
- if: github.event_name == 'pull_request'
  run: |
    git fetch --depth=1 origin main:refs/remotes/origin/main
    node scripts/check-baseline.mjs
```

A reviewer must make an exception in two cases: a preset update that adds rules, and old code that moves to another file. Reviewers must also look at changes to `oxlint.config.ts` and at new disable comments.

## 7. Repair old reports in small pull requests

Choose the size of the pull requests for your repository:

- **Small repository:** use a few pull requests by topic, such as simple repairs, types, and then size and complexity. `test-renderer` removed its full baseline in three pull requests.
- **Large repository:** use one pull request for each rule. If a rule has many reports, use one pull request for each folder.

Do these steps for each pull request:

1. Remove the rule from the baseline, so that lint reports it again. Save this script as `scripts/unsuppress.mjs`. It takes one rule and an optional folder, so run it for each rule of the pull request:

   ```js
   import { readFileSync, writeFileSync } from 'node:fs';

   const file = 'oxlint-suppressions.json';
   const [rule, folder = ''] = process.argv.slice(2);
   const baseline = JSON.parse(readFileSync(file, 'utf8'));

   for (const [path, rules] of Object.entries(baseline)) {
     if (path.startsWith(folder)) {
       delete rules[rule];
     }
   }

   writeFileSync(file, `${JSON.stringify(baseline, null, 2)}\n`);
   ```

   Use the rule name from the baseline. Run only one of these commands:
   - For the full repository: `node scripts/unsuppress.mjs typescript/no-explicit-any`
   - For one folder, with `/` at the end: `node scripts/unsuppress.mjs typescript/no-explicit-any src/cart/`

2. Repair the reports of these rules, until `npx oxlint` does not show them. Lint can still fail, because a repair can also remove old reports of other rules.
3. Run `npx oxlint --prune-suppressions`.
4. Run `npx oxlint` again. It must pass now. Then run the type check and the tests.

### Do not repair code only to satisfy lint

Lint and tests can pass although a repair makes the code worse. In `test-renderer`, an agent changed how a comparison function works and replaced a React context, only to remove type assertions. The reviewer restored both, with a disable comment.

If the code is correct, prefer a disable comment with a reason to a change of runtime code:

```ts
// oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the `in` check above proves that the key exists
const key = name as keyof Theme;
```

The agent lists each disable comment and each change of runtime code in the pull request description. The reviewer then decides on each one.

### Order of the rules

Start with the rules that find real bugs:

| Order | Rules               | Examples                                                              | Review                                                                               |
| ----- | ------------------- | --------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| 1     | Bugs                | `no-floating-promises`, `await-thenable`, `eqeqeq`                    | Check the behavior. A repair can change it.                                          |
| 2     | React and effects   | `set-state-in-effect`, `no-derived-state`                             | Test the screen.                                                                     |
| 3     | Types               | `no-explicit-any`, `no-unsafe-*`, `quality/no-unsafe-dictionary-type` | Look for a real type, not a new assertion.                                           |
| 4     | Small style rules   | `prefer-node-protocol`, `catch-error-name`                            | Quick.                                                                               |
| 5     | Size and complexity | `max-lines`, `complexity`, `max-params`                               | Repair them when you change the file for another reason.                             |
| 6     | Comments            | `no-excuses/no-comments`                                              | Read each deleted comment. Some explain a real constraint, and an agent can lose it. |

You do not have to reach zero. The baseline already limits new reports, so stop when a repair costs more than it gives.

When the baseline is empty (`{}`), delete it in one pull request, together with the two scripts, their CI step, and the baseline lines in `AGENTS.md` or `CLAUDE.md`.

If the repairs of a rule make your code worse, [turn the rule off](../README.md#change-a-rule) and write the reason in the commit message.

## Without a baseline

1. Add the preset, and turn off each rule that fails. Commit this as a passing change.
2. Turn on one rule, repair its reports, and commit. Repeat this for each rule, in the order of [step 7](#7-repair-old-reports-in-small-pull-requests).

This method uses only documented features of Oxlint. Its disadvantage is that agents can break a rule in new code until you turn the rule on.

## Let an agent do it

Use a separate prompt for each part. For the first pull request:

```text
Adopt @callstack/oxlint-preset in this repository. Follow
https://github.com/callstack/oxlint-preset/blob/main/docs/adoption.md

Find out if the project has no linter, ESLint, or another Oxlint configuration,
and choose the preset that fits the stack. Do only steps 1 to 5, on one branch,
with one commit for each step that changes files. Run the type check and the tests after step 2.
Lint must pass at the end, and it must run in CI for every pull request.
If you have fewer than 20 reports after step 2, repair them and skip step 4.

Before step 2, ask me if I want the rule no-excuses/no-comments, which reports most
comments. Tell me why the guide recommends it, what it permits, what it costs, and how
many reports it gives here. Wait for my answer before you record the baseline.

Do not turn off rules without my approval, except the rules that "Known limits" in
the README tells you to turn off for this project.
At the end, tell me:
- the rules that the project had before and does not have now
- the number of reports in the baseline for each rule, or that there is no baseline
- the rules that you recommend to repair first, or to turn off, with reasons
```

After you merge it, and only if the project has a baseline:

```text
Do step 6 of https://github.com/callstack/oxlint-preset/blob/main/docs/adoption.md
on a new branch from main. Show that the check fails when a count in the baseline
increases, and that it passes without a change.
```

Then, for each pull request that repairs old reports. Name one rule, or the rules of one topic:

```text
Do step 7 of https://github.com/callstack/oxlint-preset/blob/main/docs/adoption.md
for typescript/no-floating-promises. Repair only the rules that I named.

Do not change runtime code only to satisfy a type or style rule. If the code is
correct, add a disable comment with a reason. In the pull request description, list:
- each new disable comment, with its reason
- each repair that changes runtime code, and why it is necessary
```
