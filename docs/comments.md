# The comment rule

[`no-excuses/no-comments`](https://github.com/mdjastrzebski/oxlint-plugin-no-excuses) is on by default in all presets, also in tests. It reports comments, but it permits:

- JSDoc on your public API: the items that your entrypoints export.
- Directives with a reason, such as `// @ts-expect-error: the types are wrong`.
- Facts from outside your code, such as `// External fact: Safari drops the first frame after resume.`
- References to an issue, a specification or another source, such as `// Ref: #12 Remove this check after the fix.` A comment with a link but without a template is reported.
- License headers.

## `Cannot check JSDoc`

The rule finds the entrypoints in `exports` (or `main`) of the nearest `package.json`. If it cannot find source files there, it reports `Cannot check JSDoc` in each file with JSDoc that it must check. Then set the rule in your configuration:

- **Library that exports build output, such as `dist`:** set `entries` to the source entrypoints.
- **App with no public API:** set `jsdoc` to `exported` or `none`. If `main` is a source file, such as `index.ts`, the rule uses it as the entrypoint. It then reports `JSDoc not allowed here`, not `Cannot check JSDoc`.
- **Monorepo:** if an entrypoint re-exports a workspace package whose `exports` point to build output, add the source entrypoint of each package to `entries`, for example `packages/*/src/index.ts`. Without it, the rule can report JSDoc that is public.

For example, for a library that exports build output:

```ts
rules: {
  'no-excuses/no-comments': ['error', { jsdoc: 'public', entries: ['src/index.ts'] }],
},
```

## Change the rule

| Goal                                          | Value of `no-excuses/no-comments`                           |
| --------------------------------------------- | ----------------------------------------------------------- |
| Permit JSDoc only on the public API (default) | `['error', { jsdoc: 'public' }]`                            |
| The same, with explicit entrypoints           | `['error', { jsdoc: 'public', entries: ['src/index.ts'] }]` |
| Permit JSDoc on all exports                   | `['error', { jsdoc: 'exported' }]`                          |
| Permit all JSDoc                              | `['error', { jsdoc: 'all' }]`                               |
| Permit no JSDoc                               | `['error', { jsdoc: 'none' }]`                              |
| Turn the rule off                             | `'off'`                                                     |

The plugin has [more options](https://github.com/mdjastrzebski/oxlint-plugin-no-excuses#options), for example for directives and for your own comment templates. If your project has many old comments, follow its [adoption guide](https://github.com/mdjastrzebski/oxlint-plugin-no-excuses/blob/main/docs/adoption.md).

To turn the rule off only in tests, use `overrides`:

```ts
overrides: [
  { files: ['**/*.test.{ts,tsx}'], rules: { 'no-excuses/no-comments': 'off' } },
],
```

## Next

- [Decide if you want the comment rule](adoption.md#decide-if-you-want-the-comment-rule)
- [Why JSDoc is permitted only on the public API](rule-choices.md#why-jsdoc-is-permitted-only-on-the-public-api)
