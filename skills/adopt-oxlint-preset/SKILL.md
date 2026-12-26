---
name: adopt-oxlint-preset
description: Use when the user wants to add @callstack/oxlint-preset to a project ("adopt the Callstack Oxlint preset", "move from ESLint to the Callstack preset"), check its lint baseline in CI, or repair old lint reports. Gives one reviewable pull request at a time.
---

# Adopt the Oxlint preset

Turn on all rules immediately, and record old reports in a baseline, `oxlint-suppressions.json`. Do one part for each run, then stop:

- No preset in the project: **Part A**.
- The baseline is merged, but CI does not check it: **Part B**.
- The user asks to repair old reports: [repair](references/repair.md).

Run all commands, also in CI, from the folder of `oxlint.config.ts`. Oxlint reads the baseline only from the current folder.

## Part A: Add the preset

1. Follow [setup](references/setup.md).
2. If `lib` in `tsconfig.json` is older than ES2022, turn off `unicorn/prefer-string-replace-all` and `prefer-object-has-own`.
3. Run `npx oxlint --fix`, the formatter, and `npx oxlint` again. Do not use `--fix-suggestions` or `--fix-dangerously`: they can change behavior.
4. Repair the [reports that a baseline must not contain](references/setup.md#before-the-baseline).
5. If `no-excuses/no-comments` is new for the project, tell the user its number of reports and [what it permits](https://github.com/callstack/oxlint-preset#comments). Recommend it, and wait for a yes or no.
6. If at most about 20 simple reports remain, [repair them](references/repair.md#how-to-repair) and skip the baseline. Else run `npx oxlint --suppress-all`, and make the formatter ignore `oxlint-suppressions.json`.
7. Add the [agent rules](references/agent-rules.md).
8. Lint, the type check and the tests must pass, with and without build output. CI must run lint for each pull request, with the locked dependency versions, because other types change the counts.

## Part B: Check the baseline in CI

1. Copy [check-baseline.mjs](scripts/check-baseline.mjs) to `scripts/`. It fails if a count is higher than on `origin/main`, or on the Git ref in its first argument.
2. Run it in its own job, only for pull requests, on the merge commit (the default of `actions/checkout`). First fetch the base:
   - Shallow checkout: `git fetch --depth=1 origin +main:refs/remotes/origin/main`
   - Full clone: `git fetch origin main`, because `--depth` removes its history.
3. Recommend to keep the job optional, so that a maintainer can accept a correct increase, but not with auto-merge or agents that merge.

## Rules

- Ask before you turn off a rule, except the two in step 2.
- After Part A, do not run `--suppress-all`, although Oxlint suggests it.

## Report

In the pull request, list lost and disabled rules, baseline counts for each rule, new disable comments, changes of runtime code, and the next part. Tell the user to make lint a required check. ESLint can stay in the lockfile as a peer dependency.
