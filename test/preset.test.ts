import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';

const root = fileURLToPath(new URL('..', import.meta.url));

type Report = { diagnostics: Array<{ code?: string; filename: string; message: string }> };

const diagnose = (name: string) => {
  const args = ['-c', `${root}test/configs/${name}.mjs`, '-f', 'json', 'src'];
  const { stdout } = spawnSync(`${root}node_modules/.bin/oxlint`, args, {
    cwd: `${root}test/fixtures`,
    encoding: 'utf8',
  });
  const report = JSON.parse(stdout) as Report;
  return report.diagnostics;
};

const lint = (name: string) => new Set(diagnose(name).map(({ code }) => code));

const BASE = [
  'typescript(no-explicit-any)',
  'typescript(no-non-null-assertion)',
  'typescript(no-unsafe-type-assertion)',
  'typescript(no-deprecated)',
  'typescript(no-floating-promises)',
  'typescript(ban-ts-comment)',
  'typescript(switch-exhaustiveness-check)',
  'import(no-cycle)',
  'eslint(max-params)',
  'no-excuses(no-comments)',
  'jest(no-disabled-tests)',
  'jest(expect-expect)',
  'jest(no-conditional-expect)',
];
const REACT = [
  'react-doctor(effect-needs-cleanup)',
  'react(no-array-index-key)',
  'react(set-state-in-effect)',
  'react(static-components)',
];
const EXPECTED = {
  node: BASE,
  react: [...BASE, ...REACT],
  'nitro-ui': [
    ...BASE,
    ...REACT,
    'eslint(no-restricted-imports)',
    'react-doctor(rn-no-falsy-and-render)',
    'react-doctor(rn-no-raw-text)',
  ],
  'react-native': [
    ...BASE,
    ...REACT,
    'react-doctor(rn-no-raw-text)',
    'react-doctor(rn-no-falsy-and-render)',
    'react-doctor(rn-no-scroll-state)',
    'react-doctor(rn-no-dimensions-get)',
    'react-native(no-color-literals)',
    'react-native(no-unused-styles)',
    'react-native-a11y(has-valid-accessibility-descriptors)',
  ],
};

for (const [name, codes] of Object.entries(EXPECTED)) {
  test(`${name} reports the expected rules`, () => {
    const found = lint(name);
    assert.deepEqual(
      codes.filter((code) => !found.has(code)),
      [],
    );
  });
}

test('the react preset accepts text in DOM elements', () => {
  assert.equal(lint('react').has('react-doctor(rn-no-raw-text)'), false);
});

test('the node preset has no React rules', () => {
  assert.deepEqual(
    [...lint('node')].filter((code) => code?.startsWith('react')),
    [],
  );
});

test('comments need a reason, a link or an exported item', () => {
  const reports = diagnose('node').filter(({ filename }) => filename.endsWith('comments.ts'));
  assert.deepEqual(
    new Set(reports.map(({ message }) => message.split(/[.:]/u)[0])),
    new Set(['Comment not allowed', 'JSDoc not allowed here']),
  );
});

test('unclear values are errors in source files but not in tests', () => {
  const reports = diagnose('node').filter(({ filename }) =>
    /values\.(?:test\.)?ts$/u.test(filename),
  );
  const codesIn = (end: string) =>
    new Set(reports.filter(({ filename }) => filename.endsWith(end)).map(({ code }) => code));
  const found = codesIn('src/values.ts');
  const expected = [
    'eslint(no-useless-constructor)',
    'typescript(no-base-to-string)',
    'typescript(no-invalid-void-type)',
    'typescript(no-namespace)',
    'typescript(no-unnecessary-template-expression)',
    'typescript(no-unsafe-class-instance-assignment)',
    'typescript(no-unsafe-enum-comparison)',
    'typescript(prefer-reduce-type-parameter)',
    'typescript(restrict-template-expressions)',
    'typescript(unbound-method)',
    'typescript(unified-signatures)',
  ];
  assert.deepEqual(
    expected.filter((code) => !found.has(code)),
    [],
  );
  assert.deepEqual(codesIn('values.test.ts'), new Set());
});

test('the nitro-ui rules report only the bad code', () => {
  const reports = diagnose('nitro-ui').filter(
    ({ code, filename }) =>
      /nitro\.tsx|star\.ios/u.test(filename) && /^nitro-ui|no-restricted-imports/u.test(code ?? ''),
  );
  const counts = Object.groupBy(reports, ({ code }) => code ?? '');
  assert.deepEqual(
    Object.fromEntries(Object.entries(counts).map(([code, found]) => [code, found?.length])),
    {
      'eslint(no-restricted-imports)': 1,
      'nitro-ui(no-dynamic-public-env)': 2,
      'nitro-ui(no-ios-symbol-on-android)': 1,
      'nitro-ui(no-lost-subscription)': 1,
      'nitro-ui(no-short-hex-color)': 2,
      'nitro-ui(no-unstarted-animation)': 1,
    },
  );
});

test('a project can turn off a preset rule', () => {
  assert.equal(lint('custom').has('react-doctor(effect-needs-cleanup)'), false);
});
