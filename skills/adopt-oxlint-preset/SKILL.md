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

Replace `npx` with the command of the project: for example `yarn oxlint` for the installed Oxlint, and `yarn dlx` for `@oxlint/migrate`, which is not installed. The **lint folder** is the folder that contains `oxlint.config.ts`, which can be a subfolder of the repository. Run all commands from the lint folder, also in CI, because Oxlint reads the baseline only from the current folder.

## Part A: Add the preset

Follow the Git and pull request rules of the repository. If they permit it, make one branch, with one commit for each step that changes files. If they forbid commits, leave the changes in the working tree, and give the user the report. Lint can fail until step 6.

1. **Save the old rules.** Install the existing dependencies, but not the preset. Find the linter of the project, and do [Save the old rules](references/setup.md#save-the-old-rules). After you add the preset, you cannot export them.
2. **Install the preset.** Follow [setup](references/setup.md#install-the-preset).
3. **Apply the automatic fixes.** If `lib` in `tsconfig.json` is older than ES2022, turn off `unicorn/prefer-string-replace-all` and `prefer-object-has-own`, and keep them off. Run `npx oxlint --fix`, then the formatter. Run `npx oxlint` again, because the fixes can cause new reports, such as unused imports. Repair these. Read the diff, and undo a fix that hides a real problem. Then run the type check and the tests. Do not use `--fix-suggestions` or `--fix-dangerously`, because they can change behavior.
4. **Repair what a baseline cannot hold.** Follow [reports outside the baseline](references/setup.md#reports-outside-the-baseline).
5. **Ask the user about comments.** Follow [the comment question](references/setup.md#the-comment-question). Wait for the answer, because a "no" changes what the baseline contains.
6. **Record the baseline, or repair the reports now.**
   - If few reports remain, and their repairs keep the pull request easy to review, repair them with [How to repair](references/repair.md#how-to-repair), and the comments last. You then need no baseline, and Parts B and C do not apply. As a guide, this fits about 20 simple reports, but fewer if the repairs change types or behavior.
   - Else run `npx oxlint --suppress-all`. Add `oxlint-suppressions.json` to the ignored files of the formatter, because Oxlint writes it without a final newline.
7. **Update the instructions.** Follow [agent rules](references/agent-rules.md). Also correct project documents that name the old linter.
8. **Check.** `npx oxlint`, the type check and the tests must pass. If the project has a build, lint must pass with and without the build output. Find CI jobs that run lint with other dependency versions, such as a nightly job. Their type information changes the counts, so lint fails there. Recommend to run lint only with the locked versions.

## Part B: Check the baseline in CI

1. Copy [check-baseline.mjs](scripts/check-baseline.mjs) to `scripts/` in the lint folder. It compares the baseline with the one on `origin/main`, or on the Git ref in its first argument. It fails if the count of a rule increases in a file. Run the formatter of the project on it.
2. Run it in CI in its own job, from the lint folder, and only for pull requests. Tell the user not to make this job a required check. If an increase is correct, for example after a preset update that adds rules, a maintainer can then merge although the job fails. The exception is a repository that uses auto-merge, or where agents merge pull requests: nobody then sees the failed job, so recommend to require it. For a correct increase, an administrator must then bypass the check. Keep lint as a required check. Fetch the default branch first. In a shallow checkout, which is the default in GitHub Actions, use `git fetch --depth=1 origin +main:refs/remotes/origin/main`. In a full clone, use `git fetch origin main`, because `--depth` removes its history. Check out the merge commit of the pull request, not the head of its branch. `actions/checkout` does this by default. Else the check fails for old branches after a repair on `main`.
3. Show that it passes without a change, and fails after you increase a count. Then undo the increase.

## Part C: Repair old reports

Follow [repair](references/repair.md).

## Rules for all parts

- Do not turn off a rule without approval from the user, except the two rules in Part A, step 3. If a rule does not fit the project, recommend to turn it off and give the reason.
- Do not run `--suppress-all` after Part A, although Oxlint suggests it for each new report. It hides new mistakes. If a preset update adds rules, ask the user.
- If the type check or the tests fail because of your change, repair the change. If they failed before, tell the user.

## Report

Put this in the pull request description, and give the user a short summary. Leave out the items that do not apply to the part that you did:

- The rules that the project had before and does not have now, the rules that are weaker (lower severity or fewer files), the rules with other options, and the ones that you recommend to add again.
- The rules that are specific to the project: the ones that you kept, and the ones that the user agreed to remove.
- The rules that are off, with the reason.
- The number of reports in the baseline for each rule, or that there is no baseline.
- Each new disable comment, with its reason.
- Each change of runtime code, by hand or by `--fix`, and why it is necessary. Group mechanical changes.
- Problems in the code that you found and did not repair.
- The next part, and the rules to repair first. Without a baseline, say that the adoption is complete.
- For the user: make lint a required check after the merge. If the lockfile still contains ESLint, explain that two plugins name it as a peer dependency, and that the preset does not run it.
