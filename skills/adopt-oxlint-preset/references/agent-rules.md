# Agent rules

Add these lines to `AGENTS.md` or `CLAUDE.md`. Replace `npx oxlint` with the lint command of the project. If the user turned off `no-excuses/no-comments`, leave out the line about comments.

```md
## Lint

- Before you finish a task, run `npx oxlint` from the repository root. Repair all new reports.
- Do not turn off rules without approval.
- Do not change what correct code does, or make it more complex, only to pass lint. Add `// oxlint-disable-next-line <rule> -- <reason>` instead. The reason must say why the code is correct.
- List each new disable comment, and each lint repair that changes runtime code, in the pull request description.
- Do not delete a comment only to pass lint. First move its information to a name, a type or a test. If this is not possible, ask.
```

If the project has a baseline, also add:

```md
- Do not run `oxlint --suppress-all`, although Oxlint suggests it. Do not add entries to `oxlint-suppressions.json`, and do not increase its numbers.
- If you repair old reports, run `npx oxlint --prune-suppressions`, then run `npx oxlint` again.
- If you rename a file, change its path in `oxlint-suppressions.json`.
```
