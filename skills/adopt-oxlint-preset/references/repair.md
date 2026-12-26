# Repair old reports

If the project has a baseline, do all sections. If it has none, use only [How to repair](#how-to-repair) and the notes in [Order](#order), because the steps read `oxlint-suppressions.json`.

## Choose the scope

Use the rules or the topic that the user named. If they named none, use the first group in [Order](#order) that has reports.

- **Small repository:** one pull request for each topic, which is a group in [Order](#order). Tell the user which similar rules you left out.
- **Large repository:** one pull request for each rule, or for each folder if a rule has many reports.

## Steps with a baseline

1. Remove each rule of the scope from the baseline, so that lint reports it again. Run [unsuppress.mjs](../scripts/unsuppress.mjs) from the lint folder, with the rule name from the baseline:
   - Full repository: `node <skill-dir>/scripts/unsuppress.mjs typescript/no-explicit-any`
   - Several rules: `node <skill-dir>/scripts/unsuppress.mjs typescript/await-thenable,eqeqeq`
   - One folder, with `/` at the end: `node <skill-dir>/scripts/unsuppress.mjs typescript/no-explicit-any src/cart/`
2. Repair the reports of these rules, as in [How to repair](#how-to-repair). Lint can still fail after this, because a repair can also remove old reports of other rules.
3. Run `npx oxlint --prune-suppressions`. If a file has a syntax error, repair it first, because Oxlint can remove its entries.
4. Run `npx oxlint`, the type check and the tests. All must pass.
5. If the baseline is now `{}`, delete it, `scripts/check-baseline.mjs`, its CI step, its package script, and the baseline lines in `AGENTS.md` or `CLAUDE.md`.

## How to repair

Do not repair code only to satisfy lint. Lint and tests can pass although a repair makes the code worse. In one project, an agent changed how a comparison function works and replaced a React context, only to remove type assertions. The reviewer restored both.

If the code is correct and has no simple repair, add a disable comment with a reason:

```ts
// oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the `in` check above proves that the key exists
const key = name as keyof Theme;
```

Frequent cases:

- **Data from outside,** such as `await response.json()`: if the project does not validate it, use a type assertion with a disable comment. The reason names what the code trusts, for example the API contract. Recommend validation in the report, but do not add it.
- **Data that is open by design,** such as React props: define one type for it, such as `type Props = Record<string, unknown>`, and use a disable comment there. Do not invent a complex value type.
- **Tests that pass a wrong value on purpose:** use `// @ts-expect-error -- <reason>`, not a chain of assertions. List it as a disable comment.
- **Console output:** delete output only if it is clearly for debugging, and list it in the report. Keep output that a user or operator needs. For command-line scripts, ask the user to permit `no-console` in that folder.
- **Comments:** follow [What to do with each comment](https://github.com/mdjastrzebski/oxlint-plugin-no-excuses/blob/main/docs/adoption.md#what-to-do-with-each-comment). To clean old comments, show the user the table from [Clean old comments](https://github.com/mdjastrzebski/oxlint-plugin-no-excuses/blob/main/docs/adoption.md#clean-old-comments), and wait for approval before you edit the code.

If a rule needs a disable comment for most of its reports in source files, do not repair it:

- **With a committed baseline:** restore the entries of the rule in `oxlint-suppressions.json` from Git, and recommend to turn the rule off.
- **Without a committed baseline,** as in the first adoption: ask the user to turn the rule off, or to record a baseline.

## Order

Repair comments last, also if there is no baseline. Repairs for other rules make many comments unnecessary, and the old comments help you to understand the code until then. Do not wait for the group "Size and complexity", because its reports can stay.

| Order | Rules               | Examples                                                                                                           | Take care                                                                       |
| ----- | ------------------- | ------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------- |
| 1     | Bugs                | `no-floating-promises`, `await-thenable`, `eqeqeq`, `switch-exhaustiveness-check`, `restrict-template-expressions` | A repair can change behavior. Tell the user.                                    |
| 2     | React and effects   | `set-state-in-effect`, `no-derived-state`                                                                          | Test the screen, or ask the user to test it.                                    |
| 3     | Types               | `no-explicit-any`, `no-unsafe-*`, all `quality/*` type rules                                                       | Find the real type. Do not add a new assertion.                                 |
| 4     | Small style rules   | `prefer-node-protocol`, `catch-error-name`                                                                         |                                                                                 |
| 5     | Size and complexity | `max-lines`, `complexity`, `max-params`                                                                            | Repair a file only if you change it for another reason, or the user asks.       |
| 6     | Comments            | `no-excuses/no-comments`                                                                                           | Keep the constraints that comments explain. List each deleted one that has one. |
