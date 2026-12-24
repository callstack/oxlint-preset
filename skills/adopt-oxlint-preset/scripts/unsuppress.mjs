import { readFileSync, writeFileSync } from 'node:fs';

const file = 'oxlint-suppressions.json';
const [ruleList, folder = ''] = process.argv.slice(2);
const baseline = JSON.parse(readFileSync(file, 'utf8'));

for (const rule of ruleList.split(',')) {
  const entries = Object.entries(baseline).filter(
    ([path, rules]) => path.startsWith(folder) && rules[rule] !== undefined,
  );
  if (entries.length === 0) {
    throw new Error(
      ['The baseline has no reports for this rule and folder:', rule, folder].join(' '),
    );
  }
  for (const [, rules] of entries) {
    delete rules[rule];
  }
}

writeFileSync(file, `${JSON.stringify(baseline, null, 2)}\n`);
