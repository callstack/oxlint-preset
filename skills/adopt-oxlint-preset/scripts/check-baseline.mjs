import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';

const file = 'oxlint-suppressions.json';
const base = process.argv[2] ?? 'origin/main';

function git(...args) {
  return execFileSync('git', ['-c', 'core.quotePath=false', ...args], {
    encoding: 'utf8',
    maxBuffer: Number.POSITIVE_INFINITY,
  });
}

const before = JSON.parse(git('show', [base, file].join(':./')));
const after = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {};

const oldPaths = new Map();
const renames = git('diff', '--name-status', '--relative', '--diff-filter=R', '-M', base);
for (const line of renames.split('\n')) {
  const [, oldPath, newPath] = line.split('\t');
  oldPaths.set(newPath, oldPath);
}

const increases = [];
for (const [path, rules] of Object.entries(after)) {
  const oldRules = before[oldPaths.get(path) ?? path] ?? {};
  for (const [rule, { count }] of Object.entries(rules)) {
    const oldCount = oldRules[rule]?.count ?? 0;
    if (count > oldCount) {
      increases.push([path, rule, 'from', oldCount, 'to', count].join(' '));
    }
  }
}

if (increases.length > 0) {
  throw new Error(
    `The baseline increased. Repair the code instead. If you did not change these files, update the branch. If the increase is correct, a maintainer must accept it.\n${increases.join('\n')}`,
  );
}
