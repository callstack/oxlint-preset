import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';

const root = fileURLToPath(new URL('..', import.meta.url));

type Report = { diagnostics: Array<{ code?: string; filename: string; message: string }> };

const diagnose = (name: string) => {
  const args = ['-c', `${root}test/fixtures/${name}.mjs`, '-f', 'json', 'src'];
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

const codesFor = (name: string, end: string) =>
  diagnose(name)
    .filter(({ filename }) => filename.endsWith(end))
    .map(({ code }) => code ?? '');

test('a switch with a default branch must still name each case', () => {
  assert.deepEqual(
    new Set(codesFor('node', 'order.ts')),
    new Set([
      'eslint(no-console)',
      'eslint(no-unreachable)',
      'eslint(no-unused-vars)',
      'typescript(restrict-plus-operands)',
      'typescript(switch-exhaustiveness-check)',
    ]),
  );
});

test('async event handlers must handle their errors', () => {
  assert.ok(codesFor('react', 'menu.tsx').includes('typescript(no-misused-promises)'));
});

test('the web preset reports elements that a keyboard cannot use', () => {
  assert.ok(codesFor('react', 'menu.tsx').includes('jsx-a11y(click-events-have-key-events)'));
});

test('each platform has its own globals', () => {
  const missing = (name: string) =>
    diagnose(name)
      .filter(({ code }) => code === 'eslint(no-undef)')
      .map(({ message }) => message.split("'")[1] ?? '')
      .toSorted((a, b) => a.localeCompare(b));
  assert.deepEqual(missing('node'), ['__DEV__', 'document', 'requestAnimationFrame']);
  assert.deepEqual(missing('react'), ['__DEV__']);
  assert.deepEqual(missing('react-native'), ['document']);
  assert.deepEqual(missing('nitro-ui'), ['document']);
});

test('CommonJS files can use require', () => {
  assert.deepEqual(codesFor('node', 'tool.cjs'), []);
});

test('tests for one platform are tests, but they cannot use any', () => {
  assert.deepEqual(codesFor('node', 'user.test.native.ts'), []);
  assert.deepEqual(codesFor('node', 'user.native.ts'), ['typescript(no-non-null-assertion)']);
  assert.deepEqual(codesFor('node', 'screen.test.ios.ts'), ['typescript(no-explicit-any)']);
});

test('the nitro-ui rules ignore code that does not import NitroUI', () => {
  assert.deepEqual(codesFor('nitro-ui', 'unrelated.ts'), []);
});

test('the fix for an unused import keeps its side effects', () => {
  const directory = mkdtempSync(`${root}test/fixtures/fix-`);
  try {
    const file = `${directory}/order.ts`;
    copyFileSync(`${root}test/fixtures/src/order.ts`, file);
    spawnSync(
      `${root}node_modules/.bin/oxlint`,
      ['-c', `${root}test/fixtures/node.mjs`, '--fix', file],
      { cwd: `${root}test/fixtures` },
    );
    assert.match(readFileSync(file, 'utf8'), /vendor-setup/u);
  } finally {
    rmSync(directory, { force: true, recursive: true });
  }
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
