# Repair old reports

## Choose the scope

Use the rules or the topic that the user named. If they named none, recommend the first group in [Order](#order) that has reports.

- **Small repository:** one pull request for each topic, such as simple repairs, types, or size.
- **Large repository:** one pull request for each rule, or for each folder if a rule has many reports.

## Steps

1. Remove each rule of the scope from the baseline, so that lint reports it again. Run [unsuppress.mjs](../scripts/unsuppress.mjs) from the project folder, with the rule name from the baseline:
   - Full repository: `node <skill-dir>/scripts/unsuppress.mjs typescript/no-explicit-any`
   - One folder, with `/` at the end: `node <skill-dir>/scripts/unsuppress.mjs typescript/no-explicit-any src/cart/`
2. Repair the reports of these rules. Lint can still fail after this, because a repair can also remove old reports of other rules.
3. Run `npx oxlint --prune-suppressions`. If a file has a syntax error, repair it first, because Oxlint can remove its entries.
4. Run `npx oxlint`, the type check and the tests. All must pass.
5. If the baseline is now `{}`, delete it, `scripts/check-baseline.mjs`, its CI step, and the baseline lines in `AGENTS.md` or `CLAUDE.md`.

## Do not repair code only to satisfy lint

Lint and tests can pass although a repair makes the code worse. In one project, an agent changed how a comparison function works and replaced a React context, only to remove type assertions. The reviewer restored both.

If the code is correct and has no simple repair, add a disable comment with a reason:

```ts
// oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the `in` check above proves that the key exists
const key = name as keyof Theme;
```

If most reports of a rule need a disable comment, stop and recommend to turn the rule off.

## Order

| Order | Rules               | Examples                                                              | Take care                                                                       |
| ----- | ------------------- | --------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| 1     | Bugs                | `no-floating-promises`, `await-thenable`, `eqeqeq`                    | A repair can change behavior. Tell the user.                                    |
| 2     | React and effects   | `set-state-in-effect`, `no-derived-state`                             | Test the screen, or ask the user to test it.                                    |
| 3     | Types               | `no-explicit-any`, `no-unsafe-*`, `quality/no-unsafe-dictionary-type` | Find the real type. Do not add a new assertion.                                 |
| 4     | Small style rules   | `prefer-node-protocol`, `catch-error-name`                            |                                                                                 |
| 5     | Size and complexity | `max-lines`, `complexity`, `max-params`                               | Repair a file only if you change it for another reason, or the user asks.       |
| 6     | Comments            | `no-excuses/no-comments`                                              | Keep the constraints that comments explain. List each deleted one that has one. |
