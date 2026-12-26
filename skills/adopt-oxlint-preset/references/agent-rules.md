# Agent rules

Add these lines to `AGENTS.md` or `CLAUDE.md`, with the real commands and folder:

```md
## Lint

- Before you finish a task, run `<lint>` from <folder>. Repair all new reports.
- Do not turn off rules without approval.
- Do not change correct code only to pass lint. Add `// oxlint-disable-next-line <rule> -- <reason>`.
- List new disable comments, and lint repairs that change runtime code, in the pull request description.
```

With a baseline, also add:

```md
- Do not run `oxlint --suppress-all`, and do not increase the numbers in `oxlint-suppressions.json`.
- After you repair old reports, run `<prune>`, then `<lint>`.
- If you rename a file, change its path in `oxlint-suppressions.json`.
```

With `no-excuses/no-comments`, also copy the `## Comments` block from [What to do with each comment](https://github.com/mdjastrzebski/oxlint-plugin-no-excuses/blob/main/docs/adoption.md#what-to-do-with-each-comment).
