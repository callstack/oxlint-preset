# Agent rules

Add the lines below to the agent instructions that the repository already has, such as `AGENTS.md` or `CLAUDE.md`. If it has none, create `AGENTS.md` in the repository root. First replace the placeholders with the real values:

- `<lint>`: the lint command, such as `pnpm lint`.
- `<prune>`: the command that prunes the baseline, such as `pnpm exec oxlint --prune-suppressions`.
- `<folder>`: "the repository root", or the path of the lint folder, such as `packages/app`.

If the user turned off `no-excuses/no-comments`, leave out the line that starts with "Do not delete a comment".

```md
## Lint

- Before you finish a task, run `<lint>` from <folder>. Repair all new reports.
- Do not turn off rules without approval.
- Do not change what correct code does, or make it more complex, only to pass lint. Add `// oxlint-disable-next-line <rule> -- <reason>` instead. The reason must say why the code is correct.
- List each new disable comment, and each lint repair that changes runtime code, in the pull request description.
- Do not delete a comment only to pass lint. First move its information to a name, a type or a test. If this is not possible, ask.
```

If the project has a baseline, also add:

```md
- Do not run `oxlint --suppress-all`, although Oxlint suggests it. Do not add entries to `oxlint-suppressions.json`, and do not increase its numbers.
- If you repair old reports, run `<prune>` from <folder>, then run `<lint>` again.
- If you rename a file, change its path in `oxlint-suppressions.json`.
```
