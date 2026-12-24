import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test, type TestContext } from 'node:test';
import { fileURLToPath } from 'node:url';

const scripts = fileURLToPath(new URL('../skills/adopt-oxlint-preset/scripts/', import.meta.url));
const baselineFile = 'oxlint-suppressions.json';
const source = 'export const value = 1;\n'.repeat(5);

type Counts = Record<string, Record<string, { count: number }>>;

const OLD: Counts = {
  'src/cart/a.ts': { eqeqeq: { count: 1 }, 'max-params': { count: 2 } },
  'src/b.ts': { eqeqeq: { count: 1 } },
};

const run = (cwd: string, command: string, args: Array<string>) =>
  spawnSync(command, args, { cwd, encoding: 'utf8' });

const git = (cwd: string, ...args: Array<string>) => {
  const identity = ['-c', 'user.name=test', '-c', 'user.email=test@example.com'];
  const { status, stderr } = run(cwd, 'git', [...identity, ...args]);
  assert.equal(status, 0, stderr);
};

const writeBaseline = (cwd: string, counts: Counts) => {
  writeFileSync(path.join(cwd, baselineFile), JSON.stringify(counts));
};

const createProject = (context: TestContext, folder = '') => {
  const root = mkdtempSync(path.join(tmpdir(), 'adopt-'));
  context.after(() => {
    rmSync(root, { recursive: true });
  });
  const cwd = path.join(root, folder);
  mkdirSync(path.join(cwd, 'src/cart'), { recursive: true });
  writeFileSync(path.join(cwd, 'src/cart/a.ts'), source);
  writeFileSync(path.join(cwd, 'src/b.ts'), `// b\n${source}`);
  writeBaseline(cwd, OLD);
  git(root, 'init', '--quiet');
  git(root, 'add', '.');
  git(root, 'commit', '--quiet', '--message', 'base');
  return cwd;
};

const check = (cwd: string) => run(cwd, 'node', [`${scripts}check-baseline.mjs`, 'HEAD']);

test('check-baseline accepts an equal or smaller baseline', (context) => {
  const cwd = createProject(context);
  assert.equal(check(cwd).status, 0);
  writeBaseline(cwd, { 'src/b.ts': { eqeqeq: { count: 1 } } });
  assert.equal(check(cwd).status, 0);
});

test('check-baseline reads a baseline of more than 1 MiB', (context) => {
  const cwd = createProject(context);
  const paths = Array.from(
    { length: 20_000 },
    (_, index) => `src/${'folder/'.repeat(5)}${index}.ts`,
  );
  writeBaseline(cwd, Object.fromEntries(paths.map((name) => [name, { eqeqeq: { count: 1 } }])));
  git(cwd, 'commit', '--quiet', '--all', '--message', 'large baseline');
  assert.equal(check(cwd).status, 0);
});

test('check-baseline rejects a higher count', (context) => {
  const cwd = createProject(context);
  writeBaseline(cwd, { ...OLD, 'src/b.ts': { eqeqeq: { count: 2 } } });
  const { status, stderr } = check(cwd);
  assert.equal(status, 1);
  assert.match(stderr, /src\/b\.ts eqeqeq from 1 to 2/u);
});

test('check-baseline rejects a report that moves to another file', (context) => {
  const cwd = createProject(context);
  writeBaseline(cwd, { 'src/cart/a.ts': { eqeqeq: { count: 2 } } });
  assert.match(check(cwd).stderr, /src\/cart\/a\.ts eqeqeq from 1 to 2/u);
});

test('check-baseline follows a renamed file in a subfolder project', (context) => {
  const cwd = createProject(context, 'packages/app');
  renameSync(path.join(cwd, 'src/b.ts'), path.join(cwd, 'src/c.ts'));
  git(cwd, 'add', '.');
  writeBaseline(cwd, { 'src/c.ts': { eqeqeq: { count: 1 } } });
  const { status, stderr } = check(cwd);
  assert.equal(status, 0, stderr);
});

const unsuppress = (cwd: string, ...args: Array<string>) => {
  assert.equal(run(cwd, 'node', [`${scripts}unsuppress.mjs`, ...args]).status, 0);
  return JSON.parse(readFileSync(path.join(cwd, baselineFile), 'utf8')) as Counts;
};

test('unsuppress rejects a rule that is not in the baseline', (context) => {
  const cwd = createProject(context);
  const { status, stderr } = run(cwd, 'node', [`${scripts}unsuppress.mjs`, 'max-params', 'lib/']);
  assert.equal(status, 1);
  assert.match(stderr, /no reports for this rule and folder: max-params lib\//u);
});

test('unsuppress removes rules from the repository or from one folder', (context) => {
  const cwd = createProject(context);
  assert.deepEqual(unsuppress(cwd, 'eqeqeq', 'src/cart/'), {
    'src/b.ts': { eqeqeq: { count: 1 } },
    'src/cart/a.ts': { 'max-params': { count: 2 } },
  });
  assert.deepEqual(unsuppress(cwd, 'eqeqeq,max-params'), { 'src/b.ts': {}, 'src/cart/a.ts': {} });
});

function runCompareRules(
  context: TestContext,
  before: object,
  after: object,
  files: Array<string> = [],
) {
  const cwd = createProject(context);
  for (const file of files) {
    mkdirSync(path.join(cwd, path.dirname(file)), { recursive: true });
    writeFileSync(path.join(cwd, file), source);
  }
  git(cwd, 'add', '.');
  writeFileSync(path.join(cwd, 'before.json'), JSON.stringify(before));
  writeFileSync(path.join(cwd, 'after.json'), JSON.stringify(after));
  return run(cwd, 'node', [`${scripts}compare-rules.mjs`, 'before.json', 'after.json']);
}

function compareRules(
  context: TestContext,
  before: object,
  after: object,
  files: Array<string> = [],
) {
  const [lost, weaker, changed] = runCompareRules(context, before, after, files)
    .stdout.trimEnd()
    .split(/^Rules .*:\n/mu)
    .slice(1)
    .map((section) => section.trim().split(/\n\s*/u));
  return { lost, weaker, changed };
}

test('compare-rules lists lost rules and changed options', (context) => {
  const before = {
    rules: { eqeqeq: 'deny', '@typescript-eslint/no-namespace': 'error', 'no-var': 'off' },
    overrides: [{ files: ['src/**'], rules: { 'max-params': ['error', 3], 'no-alert': 'warn' } }],
  };
  const after = {
    rules: { 'max-params': ['error', 4], 'typescript/no-namespace': 'error' },
    overrides: [{ files: ['src/**'], rules: { 'eslint/no-alert': 'error' } }],
  };
  assert.deepEqual(compareRules(context, before, after), {
    lost: ['eqeqeq'],
    weaker: ['none'],
    changed: ['max-params: [3] -> [4] in 2 files (src/b.ts, src/cart/a.ts)'],
  });
});

test('compare-rules lists rules with a lower severity', (context) => {
  const result = compareRules(
    context,
    { rules: { eqeqeq: 'deny' } },
    { rules: { eqeqeq: 'warn' } },
  );
  assert.deepEqual(result, {
    lost: ['none'],
    weaker: ['eqeqeq: error -> warning in 2 files (src/b.ts, src/cart/a.ts)'],
    changed: ['none'],
  });
});

test('compare-rules says where a rule is still active', (context) => {
  const everywhere = { rules: { eqeqeq: 'deny' } };
  const onlyTests = { overrides: [{ files: ['tests/*.js'], rules: { eqeqeq: 'deny' } }] };
  const notInTests = {
    ...everywhere,
    overrides: [{ files: ['tests/*.js'], excludeFiles: ['tests/a.js'], rules: { eqeqeq: 'off' } }],
  };
  const files = ['tests/a.js', 'tests/b.js'];
  assert.deepEqual(compareRules(context, everywhere, onlyTests, files).weaker, [
    'eqeqeq: error -> off in 2 files (src/b.ts, src/cart/a.ts), still active in 2 files (tests/a.js, tests/b.js)',
  ]);
  assert.deepEqual(compareRules(context, everywhere, notInTests, files).weaker, [
    'eqeqeq: error -> off in 1 file (tests/b.js), still active in 3 files (src/b.ts, src/cart/a.ts, tests/a.js)',
  ]);
  assert.deepEqual(compareRules(context, notInTests, everywhere, files).weaker, ['none']);
});

test('compare-rules lists a new override that turns off an old override', (context) => {
  const typescript = { files: ['**/*.ts'], rules: { eqeqeq: 'deny' } };
  const buildScripts = { files: ['scripts/**'], rules: { eqeqeq: 'off' } };
  const result = compareRules(
    context,
    { overrides: [typescript] },
    { overrides: [typescript, buildScripts] },
    ['scripts/run.ts'],
  );
  assert.deepEqual(result.weaker, [
    'eqeqeq: error -> off in 1 file (scripts/run.ts), still active in 2 files (src/b.ts, src/cart/a.ts)',
  ]);
});

test('compare-rules matches the patterns of overrides', (context) => {
  const before = {
    overrides: [
      { files: ['**/*.ts'], rules: { eqeqeq: 'deny' } },
      { files: ['**/__tests__/**/*.[jt]s?(x)'], rules: { 'no-alert': 'deny' } },
    ],
  };
  const after = {
    overrides: [
      { files: ['*.ts'], rules: { eqeqeq: 'deny' } },
      { files: ['./scripts/**'], rules: { 'no-alert': 'deny' } },
    ],
  };
  const files = ['scripts/run.ts', 'src/.hidden/c.ts', 'src/__tests__/d.ts'];
  assert.deepEqual(compareRules(context, before, after, files), {
    lost: ['none'],
    weaker: [
      'no-alert: error -> off in 1 file (src/__tests__/d.ts), still active in 1 file (scripts/run.ts)',
    ],
    changed: ['none'],
  });
});

test('compare-rules gives the number of files and some examples', (context) => {
  const { stdout } = runCompareRules(
    context,
    { rules: { eqeqeq: 'deny' } },
    { rules: { eqeqeq: 'warn' } },
    ['src/c.ts', 'src/d.ts'],
  );
  assert.match(stdout, /^Files compared: 4\./u);
  assert.match(stdout, /in 4 files \(such as src\/b\.ts, src\/c\.ts, src\/cart\/a\.ts\)/u);
});

test('compare-rules names the files that new ignore patterns remove', (context) => {
  const { stdout } = runCompareRules(
    context,
    { rules: { eqeqeq: 'deny' }, ignorePatterns: ['dist/'] },
    { rules: { eqeqeq: 'deny' }, ignorePatterns: ['dist/', '*.config.{js,ts}', 'cart/', '/b.js'] },
    ['app/dist/e.js', 'app/b.js', 'b.js', 'jest.config.js'],
  );
  assert.match(stdout, /^Files compared: 2\./u);
  assert.match(
    stdout,
    /New ignorePatterns remove 3 files \(b\.js, jest\.config\.js, src\/cart\/a\.ts\) from lint\./u,
  );
});

test('compare-rules fails if Git tracks no file to compare', (context) => {
  const config = { rules: { eqeqeq: 'deny' }, ignorePatterns: ['src/'] };
  const { status, stderr } = runCompareRules(context, config, config);
  assert.equal(status, 1);
  assert.match(stderr, /Git tracks no linted files/u);
});
