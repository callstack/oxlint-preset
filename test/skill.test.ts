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

test('unsuppress removes a rule from the repository or from one folder', (context) => {
  const cwd = createProject(context);
  assert.deepEqual(unsuppress(cwd, 'eqeqeq', 'src/cart/'), {
    'src/b.ts': { eqeqeq: { count: 1 } },
    'src/cart/a.ts': { 'max-params': { count: 2 } },
  });
  assert.deepEqual(unsuppress(cwd, 'eqeqeq'), {
    'src/b.ts': {},
    'src/cart/a.ts': { 'max-params': { count: 2 } },
  });
});
