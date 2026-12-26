# Adopt a preset in an existing project

A strict preset reports many problems in existing code. You do not have to repair them before you start. We recommend to **enable all rules immediately, and record the existing reports in a baseline**. Lint then passes, and fails when a file gets more reports of a rule. It also fails after you repair a report, until you run `npx oxlint --prune-suppressions`.

This is important if agents write your code. Agents copy the code around them, so a partly strict configuration teaches them the wrong patterns.

## Start

Install the skill, and ask your agent to adopt the preset:

```sh
npx skills add callstack/oxlint-preset
```

```text
Use the adopt-oxlint-preset skill to add the Callstack Oxlint preset to this project.
```

The skill works for projects with no linter, with ESLint, or with other Oxlint rules. It keeps the rules that are specific to your project, such as restricted imports. If you prefer to do the work by hand, follow the [skill](../skills/adopt-oxlint-preset/SKILL.md) as a checklist.

## What to expect

1. **First pull request:** adds the preset, applies the automatic fixes, records the baseline in `oxlint-suppressions.json`, and adds lint rules for your agents. After you merge it, make lint a required check.
2. **Second pull request:** adds a CI check that fails if a count in the baseline increases. Keep this check optional, so that a maintainer can accept a correct increase. Make it required only if you use auto-merge, or if agents merge pull requests.
3. **Later pull requests:** repair the old reports. A small repository needs a few, by topic. A large one needs one for each rule. Start with the rules that find bugs, and [clean the comments last](#decide-if-you-want-the-comment-rule).

You do not have to repair everything. Stop when a repair costs more than it gives. If you have only a few simple reports at the start, the agent repairs them immediately. You then do not need a baseline.

## Decide if you want the comment rule

[`no-excuses/no-comments`](../README.md#comments) reports most comments, because agents often use a comment to excuse unclear code. We recommend it, but not every team wants it, so the agent asks you. JSDoc on exported items, license headers, and comments that start with `External fact:` or `Ref:` stay permitted.

This is an important rule, but the hardest one to adopt, because each comment needs a decision. Turn it on **first**, with the old comments in the baseline, so that agents cannot add new excuses. Clean the old comments **last**: repairs for other rules make many of them unnecessary, and until then they help to understand the code.

The [adoption guide of the rule](https://github.com/mdjastrzebski/oxlint-plugin-no-excuses/blob/main/docs/adoption.md) explains what to do with each comment.

## What to review

- **Disable comments:** agents add one with a reason if the code is correct. This is better than a change of runtime code that only satisfies lint. Check that you agree with each reason.
- **Changes of runtime code:** lint and tests can pass although a repair makes the code worse. The agent lists these changes in the pull request.
- **Deleted comments:** check that no important information is lost.
- **Larger baseline:** when a new report appears, Oxlint suggests `--suppress-all`, which hides it. Accept a larger baseline only if a preset update adds rules, or if old code moves to another file.

## Limits of the baseline

- The baseline contains only counts. Lint does not see a new report that replaces an old one of the same rule in the same file.
- The counts depend on the installed types. If a CI job runs lint with other dependency versions, such as a nightly job, lint can fail there. Run lint only with the locked versions.
- The baseline commands work in Oxlint 1.99, but [they are not stable or documented yet](https://github.com/oxc-project/oxc/issues/28275).

If your team needs stable tools, do not use a baseline. Turn off each rule that fails, then turn on one rule at a time and repair its reports. Until you turn on a rule, agents can break it in new code.
