import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';

const root = fileURLToPath(new URL('..', import.meta.url));

type Report = { diagnostics: Array<{ code?: string }> };

const lint = (name: string) => {
  const args = ['-c', `${root}test/configs/${name}.mjs`, '-f', 'json', 'src'];
  const { stdout } = spawnSync(`${root}node_modules/.bin/oxlint`, args, {
    cwd: `${root}test/fixtures`,
    encoding: 'utf8',
  });
  const report = JSON.parse(stdout) as Report;
  return new Set(report.diagnostics.map(({ code }) => code));
};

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

test('a project can turn off a preset rule', () => {
  assert.equal(lint('custom').has('react-doctor(effect-needs-cleanup)'), false);
});
