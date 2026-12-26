# Known limits

- The rules for React Native styles and `rn-no-dimensions-get` do not run on plain `.ts` files, except `*styles.ts`. This keeps large repositories fast.
- `rn-no-legacy-shadow-styles` needs React Native 0.76 or later with the New Architecture. Turn it off for older versions.
- `rn-reanimated-4-no-removed-api` needs Reanimated 4. Turn it off for Reanimated 3. The [compatibility table](https://docs.swmansion.com/react-native-reanimated/docs/guides/compatibility/) shows which React Native versions work with Reanimated 4.
- The mobile presets report `Buffer`, `__dirname`, `__filename`, `document`, `localStorage` and `sessionStorage`, except in tests, `*.config.*` and `scripts` folders. In `*.web.*` files, browser globals are permitted. In a repository that also has Node.js packages, use the `node` preset for them.
- The `nitro-ui/*` rules, except `no-dynamic-public-env`, run only in files that import a `nitro-ui-*` package. They do not see a file that contains only colors, or a file that gets NitroUI components only from your own modules.
- `void save()` satisfies the promise rules, but it does not handle an error. Write `save().catch(reportError)` if the error is important.
- `has-valid-accessibility-role` does not know some newer roles, such as `grid`. Add a disable line for them.
- npm also installs ESLint, because two plugins name it as a peer dependency. The presets do not run it.
- `react/refs` reports the builder API of `react-native-gesture-handler`.
- The automatic fixes of `prefer-string-replace-all` and `prefer-object-has-own` need `lib` ES2022 or later in `tsconfig.json`. If your `lib` is older, turn these rules off before you run `oxlint --fix`.
- Oxlint has no `import/no-extraneous-dependencies` rule, which the Callstack ESLint preset uses.
- Oxlint JS plugins are in alpha, so a new Oxlint version can break a plugin.
