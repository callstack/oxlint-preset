import { readFileSync } from 'node:fs';

const OFF = new Set(['off', 'allow', 0]);

function normalize(name) {
  return name.replace(/^eslint\//u, '').replace(/^@typescript-eslint\//u, 'typescript/');
}

function readRules(file) {
  const config = JSON.parse(readFileSync(file, 'utf8'));
  const active = new Map();
  for (const { rules = {} } of [config, ...(config.overrides ?? [])]) {
    for (const [name, value] of Object.entries(rules)) {
      const [severity, ...options] = [value].flat();
      const key = normalize(name);
      if (!OFF.has(severity)) {
        active.set(key, active.get(key) ?? new Set());
        active.get(key).add(JSON.stringify(options));
      }
    }
  }
  return active;
}

const [before, after] = process.argv.slice(2).map((file) => readRules(file));
const lost = [...before.keys()]
  .filter((name) => !after.has(name))
  .toSorted((a, b) => a.localeCompare(b));
const changed = [...before.keys()]
  .filter((name) => after.has(name) && [...before.get(name)].some((o) => !after.get(name).has(o)))
  .toSorted((a, b) => a.localeCompare(b));

const describe = (rules, name) => [...rules.get(name)].join(' or ');
const lines = ['Rules that are no longer active:', ...lost.map((name) => ['  ', name].join(''))];
lines.push('Rules with other options:');
for (const name of changed) {
  lines.push(['  ', name, ': ', describe(before, name), ' -> ', describe(after, name)].join(''));
}
process.stdout.write([...lines, ''].join('\n'));
