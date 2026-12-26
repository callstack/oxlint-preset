# Repair old reports

Make one pull request for each topic, or for each rule in a large repository. If the user named no rule, use this order: bugs, React, types, small style rules, comments. Repair size and complexity only if the user asks.

## Steps

1. Remove the rules from the baseline: `node <skill-dir>/scripts/unsuppress.mjs <rule>,<rule> [folder/]`.
2. Repair the reports.
3. Run `npx oxlint --prune-suppressions`. Repair syntax errors first, because Oxlint can remove the entries of these files.
4. Run lint, the type check and the tests.
5. If the baseline is `{}`, delete it, `check-baseline.mjs`, its CI job, and the baseline lines in the agent rules. First tell the user to remove the job from the required checks, because it would block this pull request.

## How to repair

- Do not change correct code only to satisfy lint. Add `// oxlint-disable-next-line <rule> -- <reason>`.
- If a rule needs this for most of its reports, recommend to turn it off. If there is a baseline, restore the entries of the rule.
- For data from outside, such as `response.json()`, use a type assertion with a disable comment. Recommend validation, but do not add it.
- For comments, follow [What to do with each comment](https://github.com/mdjastrzebski/oxlint-plugin-no-excuses/blob/main/docs/adoption.md#what-to-do-with-each-comment). For many comments, use the prompt in [Clean old comments](https://github.com/mdjastrzebski/oxlint-plugin-no-excuses/blob/main/docs/adoption.md#clean-old-comments).
