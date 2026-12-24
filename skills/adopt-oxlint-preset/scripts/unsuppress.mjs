import { readFileSync, writeFileSync } from 'node:fs';

const file = 'oxlint-suppressions.json';
const [rule, folder = ''] = process.argv.slice(2);
const baseline = JSON.parse(readFileSync(file, 'utf8'));

for (const [path, rules] of Object.entries(baseline)) {
  if (path.startsWith(folder)) {
    delete rules[rule];
  }
}

writeFileSync(file, `${JSON.stringify(baseline, null, 2)}\n`);
