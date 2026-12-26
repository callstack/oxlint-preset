import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';

const SOURCE_FILE = /\.(?:[cm]?[jt]sx?|astro|svelte|vue)$/u;
const EXAMPLES = 3;
const SEVERITIES = new Map([
  ...['off', 'allow', 0].map((value) => [value, 'off']),
  ...['warn', 1].map((value) => [value, 'warning']),
  ...['error', 'deny', 2].map((value) => [value, 'error']),
]);
const LEVELS = ['off', 'warning', 'error'];
const OFF = { severity: 'off', options: '[]' };

function normalize(name) {
  return name.replace(/^eslint\//u, '').replace(/^@typescript-eslint\//u, 'typescript/');
}

function readSettings(rules = {}) {
  return Object.entries(rules).map(([name, value]) => {
    const [severity, ...options] = [value].flat();
    const setting = { severity: SEVERITIES.get(severity), options: JSON.stringify(options) };
    return [normalize(name), setting];
  });
}

function readConfig(file) {
  const { rules, overrides = [], ignorePatterns = [] } = JSON.parse(readFileSync(file, 'utf8'));
  return {
    ignorePatterns,
    rules: readSettings(rules),
    overrides: overrides.map((override) => ({
      files: [override.files].flat(),
      excludeFiles: [override.excludeFiles ?? []].flat(),
      rules: readSettings(override.rules),
    })),
  };
}

function activeRules({ rules, overrides }) {
  const settings = [...rules, ...overrides.flatMap((override) => override.rules)];
  return new Set(settings.filter(([, { severity }]) => severity !== 'off').map(([name]) => name));
}

function matches(file, patterns) {
  const withoutDots = file.replaceAll(/(?<=^|\/)\./gu, '_');
  return patterns.some((pattern) => {
    const glob = pattern.includes('/') ? pattern.replace(/^\.\//u, '') : ['**', pattern].join('/');
    return path.matchesGlob(file, glob) || path.matchesGlob(withoutDots, glob);
  });
}

function isIgnored({ ignorePatterns }, file) {
  return ignorePatterns.reduce((ignored, pattern) => {
    const name = pattern.replace(/^!/u, '').replace(/\/$/u, '');
    const glob = name.includes('/') ? name.replace(/^\//u, './') : ['**', name].join('/');
    const found = matches(file, [glob, [glob, '**'].join('/')]);
    return pattern.startsWith('!') ? ignored && !found : ignored || found;
  }, false);
}

function matchingOverrides({ overrides }, file) {
  return [...overrides.keys()].filter(
    (index) =>
      matches(file, overrides[index].files) && !matches(file, overrides[index].excludeFiles),
  );
}

function resolveRules({ rules, overrides }, indexes) {
  return new Map([...rules, ...indexes.flatMap((index) => overrides[index].rules)]);
}

function groupFiles(before, after, files) {
  const groups = new Map();
  for (const file of files) {
    const indexes = [matchingOverrides(before, file), matchingOverrides(after, file)];
    const key = JSON.stringify(indexes);
    const group = groups.get(key) ?? { indexes, files: [] };
    group.files.push(file);
    groups.set(key, group);
  }
  return [...groups.values()].map((group) => ({
    files: group.files,
    oldRules: resolveRules(before, group.indexes[0]),
    newRules: resolveRules(after, group.indexes[1]),
  }));
}

function levelOf({ severity }) {
  return LEVELS.indexOf(severity);
}

function addFiles(changes, change, files) {
  changes.set(change, [...(changes.get(change) ?? []), ...files]);
}

function describeFiles(files) {
  const count = [files.length, files.length === 1 ? 'file' : 'files'].join(' ');
  const examples = files.toSorted((a, b) => a.localeCompare(b)).slice(0, EXAMPLES);
  const label = files.length > EXAMPLES ? 'such as ' : '';
  return [count, ' (', label, examples.join(', '), ')'].join('');
}

function compareRule(name, groups) {
  const weaker = new Map();
  const changed = new Map();
  const active = [];
  for (const { files, oldRules, newRules } of groups) {
    const from = oldRules.get(name) ?? OFF;
    const to = newRules.get(name) ?? OFF;
    if (to.severity !== 'off') {
      active.push(...files);
    }
    if (levelOf(to) < levelOf(from)) {
      addFiles(weaker, [name, ': ', from.severity, ' -> ', to.severity].join(''), files);
    } else if (from.severity !== 'off' && from.options !== to.options) {
      addFiles(changed, [name, ': ', from.options, ' -> ', to.options].join(''), files);
    }
  }
  const remaining = active.length > 0 ? [', still active in ', describeFiles(active)].join('') : '';
  return {
    weaker: [...weaker].map(([change, files]) => {
      const suffix = change.endsWith('-> off') ? remaining : '';
      return [change, ' in ', describeFiles(files), suffix].join('');
    }),
    changed: [...changed].map(([change, files]) => [change, ' in ', describeFiles(files)].join('')),
  };
}

const [before, after] = process.argv.slice(2).map((file) => readConfig(file));
const linted = execFileSync('git', ['ls-files', '-z'], {
  encoding: 'utf8',
  maxBuffer: Number.POSITIVE_INFINITY,
})
  .split('\0')
  .filter((file) => SOURCE_FILE.test(file) && !isIgnored(before, file));
const files = linted.filter((file) => !isIgnored(after, file));
const dropped = linted.filter((file) => isIgnored(after, file));

if (files.length === 0) {
  throw new Error('Git tracks no linted files in this folder. Run the script in the lint folder.');
}

const groups = groupFiles(before, after, files);
const stillActive = activeRules(after);
const lost = [];
const weaker = [];
const changed = [];

for (const name of [...activeRules(before)].toSorted((a, b) => a.localeCompare(b))) {
  if (stillActive.has(name)) {
    const result = compareRule(name, groups);
    weaker.push(...result.weaker);
    changed.push(...result.changed);
  } else {
    lost.push(name);
  }
}

const sections = [
  ['Rules that are no longer active:', lost],
  ['Rules that are weaker in some files:', weaker],
  ['Rules with other options:', changed],
];
const lines = sections.flatMap(([title, items]) => [
  title,
  ...(items.length > 0 ? items : ['none']).map((item) => ['  ', item].join('')),
]);
const summary = [['Files compared: ', files.length, '.'].join('')];
if (dropped.length > 0) {
  summary.push(['New ignorePatterns remove ', describeFiles(dropped), ' from lint.'].join(''));
}
process.stdout.write([...summary, ...lines, ''].join('\n'));
