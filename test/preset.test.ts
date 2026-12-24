import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';

const root = fileURLToPath(new URL('..', import.meta.url));

type Label = { span: { line: number } };
type Diagnostic = { code?: string; filename: string; labels: Array<Label>; message: string };
type Report = { diagnostics: Array<Diagnostic> };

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
      .filter(
        ({ code, filename }) => code === 'eslint(no-undef)' && filename.endsWith('globals.js'),
      )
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

test('the nitro-ui rules ignore other libraries in a NitroUI file', () => {
  const reports = diagnose('nitro-ui').filter(
    ({ code, filename }) => filename.endsWith('mixed.tsx') && code?.startsWith('nitro-ui'),
  );
  const found = reports.map(({ code, labels }) => `${code ?? ''} ${labels[0]?.span.line ?? 0}`);
  assert.deepEqual(
    new Set(found),
    new Set([
      'nitro-ui(no-short-hex-color) 8',
      'nitro-ui(no-short-hex-color) 25',
      'nitro-ui(no-unstarted-animation) 19',
    ]),
  );
});

test('mobile code cannot use browser storage or Node.js globals', () => {
  const restricted = (name: string, end: string) =>
    codesFor(name, end).filter((code) => /no-restricted-globals|no-undef/u.test(code)).length;
  for (const name of ['react-native', 'nitro-ui']) {
    assert.equal(restricted(name, 'src/mobile.js'), 5);
    assert.equal(restricted(name, 'src/mobile-typed.ts'), 5);
    assert.equal(restricted(name, 'scripts/tool.js'), 0);
    assert.equal(restricted(name, 'mobile.config.js'), 0);
  }
  assert.equal(restricted('node', 'src/mobile.js'), 0);
});

test('mobile code cannot reach missing globals through globalThis', () => {
  for (const name of ['react-native', 'nitro-ui']) {
    const found = codesFor(name, 'global-object.ts');
    assert.equal(found.filter((code) => code === 'eslint(no-restricted-globals)').length, 4);
  }
});

test('web files in a mobile app have browser globals', () => {
  for (const name of ['react-native', 'nitro-ui']) {
    const undefinedNames = diagnose(name)
      .filter(({ filename }) => filename.endsWith('screen.web.js'))
      .map(({ code, message }) => `${code ?? ''} ${message}`);
    assert.deepEqual(undefinedNames, ["eslint(no-undef) '__dirname' is not defined."]);
  }
});

test('hooks cannot read the window size once', () => {
  assert.ok(codesFor('react-native', 'useWidth.ts').includes('react-doctor(rn-no-dimensions-get)'));
});

test('tests cannot call untyped values', () => {
  assert.ok(codesFor('node', 'unsafe.ts').includes('typescript(no-unsafe-member-access)'));
  assert.deepEqual(codesFor('node', 'unsafe.test.ts'), ['typescript(no-unsafe-call)']);
});

test('an event handler can catch its errors', () => {
  assert.deepEqual(codesFor('react', 'saved.tsx'), []);
});

test('known limit: react/refs reports the gesture-handler builder', () => {
  assert.ok(
    codesFor('react-native', 'gesture.tsx').includes('react(refs)'),
    'Oxlint fixed this false report. Delete this test and the limit in README.md.',
  );
});

test('the fix for an unused import keeps its side effects', () => {
  const directory = mkdtempSync(`${root}test/fixtures/fix-`);
  try {
    const file = `${directory}/order.ts`;
    const source = readFileSync(`${root}test/fixtures/src/order.ts`, 'utf8');
    writeFileSync(file, `${source}export const isReady = !!Boolean(total);\n`);
    const { stdout } = spawnSync(
      `${root}node_modules/.bin/oxlint`,
      ['-c', `${root}test/fixtures/node.mjs`, '--fix', '-f', 'json', file],
      { cwd: `${root}test/fixtures`, encoding: 'utf8' },
    );
    const { diagnostics } = JSON.parse(stdout) as Report;
    const fixed = readFileSync(file, 'utf8');
    assert.ok(diagnostics.some(({ code }) => code === 'eslint(no-unused-vars)'));
    assert.match(fixed, /isReady = !!total;/u);
    assert.match(fixed, /vendor-setup/u);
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

test('the copied accessibility rules report only the bad code', () => {
  const codes = codesFor('react-native', 'a11y.tsx').filter((code) => /a11y/u.test(code));
  assert.deepEqual(
    codes.toSorted((a, b) => a.localeCompare(b)),
    [
      'react-native-a11y(has-accessibility-props)',
      'react-native-a11y(has-valid-accessibility-actions)',
      'react-native-a11y(has-valid-accessibility-descriptors)',
      'react-native-a11y(has-valid-accessibility-role)',
      'react-native-a11y(has-valid-accessibility-state)',
      'react-native-a11y(has-valid-accessibility-value)',
      'react-native-a11y(no-nested-touchables)',
    ],
  );
});

test('every effect needs a dependency list', () => {
  const codes = codesFor('react', 'effect-arguments.tsx');
  assert.equal(codes.filter((code) => code.startsWith('@nkzw')).length, 3);
});

test('the copy of the nkzw quality rules is current', () => {
  const read = (folder: string) =>
    readdirSync(`${root}${folder}`, { recursive: true, withFileTypes: true })
      .filter((entry) => entry.isFile())
      .map((entry) => readFileSync(`${entry.parentPath}/${entry.name}`, 'utf8'))
      .toSorted((a, b) => a.localeCompare(b));
  assert.deepEqual(read('vendor/quality'), read('node_modules/@nkzw/oxlint-config/quality'));
});

test('a project can turn off a preset rule', () => {
  assert.equal(lint('custom').has('react-doctor(effect-needs-cleanup)'), false);
});
