---
name: adopt-oxlint-preset
description: Use when the user wants to add @callstack/oxlint-preset to a project ("adopt the Callstack Oxlint preset", "move from ESLint to the Callstack preset"), or to protect or reduce its lint baseline ("check the baseline in CI", "repair the old lint reports"). Gives one reviewable pull request at a time, with passing lint and a list of the choices for the reviewer.
---

# Adopt the Oxlint preset

The project enables all rules immediately and records old reports in a baseline, `oxlint-suppressions.json`. Later pull requests repair the old reports.

Do only one part for each run, and stop after it:

- No preset in the project: do **Part A**.
- The baseline is on the default branch, and CI does not check it: do **Part B**.
- The user asks to repair old reports: do **Part C**.

Use the package manager of the project for each `npx` command. Run Oxlint from the folder that contains `oxlint.config.ts`, because Oxlint reads the baseline only from the current folder.

## Part A: Add the preset

Make one branch, with one commit for each step that changes files.

1. **Install the preset.** Follow [setup](references/setup.md) for the starting point of the project: no linter, ESLint, or other Oxlint rules.
2. **Ask the user about comments.** Run `npx oxlint` and count the reports of `no-excuses/no-comments`. Ask the user if they want this rule, with the text in [setup](references/setup.md#the-comment-question). Wait for the answer before step 5, because a "no" changes what the baseline contains.
3. **Apply the automatic fixes.** If `lib` in `tsconfig.json` is older than ES2022, first turn off `unicorn/prefer-string-replace-all` and `prefer-object-has-own`. Run `npx oxlint --fix`, then the formatter, the type check and the tests. Do not use `--fix-suggestions` or `--fix-dangerously`, because they can change behavior.
4. **Repair what a baseline cannot hold.** Remove unused `eslint-disable` comments, which `--fix` does not remove. Repair type errors, such as `typescript(TS2304)`. If the type errors are false because a file belongs to another `tsconfig`, and CI already runs `tsc`, set `options: { typeCheck: false }`.
5. **Record the baseline.** If fewer than 20 reports remain, repair them as in Part C, and skip the baseline. Else run `npx oxlint --suppress-all`, and add `oxlint-suppressions.json` to the ignored files of the formatter, because Oxlint writes it without a final newline.
6. **Add the agent rules.** Copy the lines from [agent rules](references/agent-rules.md) to `AGENTS.md` or `CLAUDE.md`.
7. **Check.** `npx oxlint`, the type check and the tests must pass.

## Part B: Check the baseline in CI

1. Copy [check-baseline.mjs](scripts/check-baseline.mjs) to `scripts/` in the project. It compares the baseline with the one on `origin/main`, or on the Git ref in its first argument. It fails if the count of a rule increases in a file.
2. Run it in CI for pull requests. Fetch the default branch first: `git fetch --depth=1 origin main:refs/remotes/origin/main`.
3. Show that it passes without a change, and fails after you increase a count. Then undo the increase.

## Part C: Repair old reports

Follow [repair](references/repair.md).

## Rules for all parts

- Do not turn off a rule without approval from the user, except the two rules in Part A, step 3. If a rule does not fit the project, recommend to turn it off and give the reason.
- Do not run `--suppress-all` after Part A, although Oxlint suggests it for each new report. It hides new mistakes. If a preset update adds rules, ask the user.
- If the type check or the tests fail because of your change, repair the change. If they failed before, tell the user.

## Report

Put this in the pull request description, and give the user a short summary:

- The rules that the project had before and does not have now.
- The number of reports in the baseline for each rule, or that there is no baseline.
- Each new disable comment, with its reason.
- Each repair that changes runtime code, and why it is necessary.
- The next part, and the rules to repair first.
- For the user: make lint a required check after the merge.
