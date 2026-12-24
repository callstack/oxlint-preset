import { readFileSync } from 'node:fs';

const ALL_FILES = 'the global rules';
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

function describeScope({ files, excludeFiles = [] }) {
  const included = [files].flat().join(', ');
  return excludeFiles.length > 0 ? [included, ...excludeFiles].join(', except ') : included;
}

function readRules(file) {
  const config = JSON.parse(readFileSync(file, 'utf8'));
  const overrides = config.overrides ?? [];
  const blocks = [
    [ALL_FILES, config.rules],
    ...overrides.map((override) => [describeScope(override), override.rules]),
  ];
  const result = new Map();
  for (const [scope, rules = {}] of blocks) {
    for (const [name, value] of Object.entries(rules)) {
      const [severity, ...options] = [value].flat();
      const scopes = result.get(normalize(name)) ?? new Map();
      scopes.set(scope, { severity: SEVERITIES.get(severity), options: JSON.stringify(options) });
      result.set(normalize(name), scopes);
    }
  }
  return result;
}

function levelOf({ severity }) {
  return LEVELS.indexOf(severity);
}

function strongest(scopes) {
  return [...scopes.values()].reduce((best, item) => (levelOf(item) > levelOf(best) ? item : best));
}

function describeRemaining(scope, scopes) {
  if (scope !== ALL_FILES) {
    return '';
  }
  const active = [...scopes].filter(([key, item]) => key !== ALL_FILES && item.severity !== 'off');
  return active.length > 0 ? `, but still active in ${active.map(([key]) => key).join('; ')}` : '';
}

function compareScopes(name, oldScopes, newScopes) {
  const weaker = [];
  const changed = [];
  for (const scope of new Set([ALL_FILES, ...oldScopes.keys(), ...newScopes.keys()])) {
    const isNewOverride = scope !== ALL_FILES && !oldScopes.has(scope);
    const from = isNewOverride
      ? strongest(oldScopes)
      : (oldScopes.get(scope) ?? oldScopes.get(ALL_FILES) ?? OFF);
    const to = newScopes.get(scope) ?? newScopes.get(ALL_FILES) ?? OFF;
    if (levelOf(to) < levelOf(from)) {
      const remaining = describeRemaining(scope, newScopes);
      weaker.push(
        [name, ': ', from.severity, ' -> ', to.severity, ' in ', scope, remaining].join(''),
      );
    } else if (from.severity !== 'off' && from.options !== to.options) {
      changed.push([name, ': ', from.options, ' -> ', to.options, ' in ', scope].join(''));
    }
  }
  return { weaker, changed };
}

const [before, after] = process.argv.slice(2).map((file) => readRules(file));
const lost = [];
const weaker = [];
const changed = [];

for (const name of [...before.keys()].toSorted((a, b) => a.localeCompare(b))) {
  const oldScopes = before.get(name);
  const newScopes = after.get(name) ?? new Map([[ALL_FILES, OFF]]);
  if (strongest(oldScopes).severity !== 'off') {
    if (strongest(newScopes).severity === 'off') {
      lost.push(name);
    } else {
      const result = compareScopes(name, oldScopes, newScopes);
      weaker.push(...result.weaker);
      changed.push(...result.changed);
    }
  }
}

const sections = [
  ['Rules that are no longer active:', lost],
  ['Rules that can be weaker in some files:', weaker],
  ['Rules with other options:', changed],
];
const lines = sections.flatMap(([title, items]) => [
  title,
  ...(items.length > 0 ? items : ['none']).map((item) => ['  ', item].join('')),
]);
process.stdout.write([...lines, ''].join('\n'));
