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

The skill works for projects with no linter, with ESLint, or with other Oxlint rules. It keeps the rules that are specific to your project, such as restricted imports, and asks you about the ones that Oxlint does not support. If you prefer to do the work by hand, follow the [skill](../skills/adopt-oxlint-preset/SKILL.md) as a checklist.

## What to expect

1. **First pull request:** adds the preset, applies the automatic fixes, records the baseline in `oxlint-suppressions.json`, and adds lint rules for your agents. After you merge it, make lint a required check.
2. **Second pull request:** adds a CI check that fails if a count in the baseline increases. Do not make this check required, so that a maintainer can accept a correct increase. But if you use auto-merge, or agents merge pull requests, make it required. An administrator must then bypass it for a correct increase.
3. **Later pull requests:** repair the old reports. A small repository needs a few, by topic. A large one needs one for each rule. Start with the rules that find bugs, and [clean the comments last](#why-comments-are-first-and-last).

You do not have to repair everything. Stop when a repair costs more than it gives. If you have only a few simple reports at the start, the agent repairs them immediately. You then do not need a baseline.

## Decide if you want the comment rule

The presets report most comments with [`no-excuses/no-comments`](../README.md#comments). Not every team wants this, so the agent asks you.

We recommend the rule, because agents often use a comment to excuse unclear code. Without it, they must use a better name, a type or a test. Comments also become wrong with time, and agents trust them. JSDoc on exported items, license headers, and comments that start with `External fact:` or `Ref:` stay permitted.

The cost is that the rule also reports useful comments that do not have this form. The baseline can keep your old comments.

The [adoption guide of the rule](https://github.com/mdjastrzebski/oxlint-plugin-no-excuses/blob/main/docs/adoption.md) explains what to do with each comment, and how to clean old comments one folder at a time. The skill uses these steps.

### Why comments are first and last

This rule is important, but it is the hard step of the adoption. Each comment needs a decision, and a wrong one can lose a fact. So turn on the rule **first**, with the old comments in the baseline. Agents then cannot add new excuses while they repair the other rules.

Clean the old comments **last**:

- Repairs for other rules remove or change code, and its comments with it.
- Better names, types and tests make many comments unnecessary.
- Old comments help you and your agents to understand the code during the other repairs.

## What to review

- **Disable comments:** agents add one with a reason if the code is correct. This is better than a change of runtime code that only satisfies lint. Check that you agree with each reason.
- **Changes of runtime code:** lint and tests can pass although a repair makes the code worse. The agent lists these changes in the pull request.
- **Deleted comments:** check that no important information is lost. The guide of the rule has [more points to check](https://github.com/mdjastrzebski/oxlint-plugin-no-excuses/blob/main/docs/adoption.md#clean-old-comments).
- **Larger baseline:** when a new report appears, Oxlint suggests `--suppress-all`, which hides it. Accept a larger baseline only if a preset update adds rules, or if old code moves to another file.

## Limits of the baseline

- The baseline contains only counts. Lint does not see a new report that replaces an old one of the same rule in the same file.
- The counts depend on the installed types. If a CI job runs lint with other dependency versions, such as a nightly job, lint can fail there. Run lint only with the locked versions.
- The baseline commands work in Oxlint 1.99, but [they are not stable or documented yet](https://github.com/oxc-project/oxc/issues/28275).

If your team needs stable tools, do not use a baseline. Turn off each rule that fails, then turn on one rule at a time and repair its reports. Until you turn on a rule, agents can break it in new code.
