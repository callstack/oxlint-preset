import type { OxlintConfig } from 'oxlint';
import nkzw from '@nkzw/oxlint-config';
import reactNative from '../src/react-native.ts';
import react from '../src/react.ts';
import { REJECTED } from '../src/rejected.ts';

const canonical = (name: string) =>
  name.replace(/^@typescript-eslint\//, 'typescript/').replace(/^import-x\//, 'import/');
const rulesOf = ({ overrides = [], rules = {} }: OxlintConfig) =>
  [rules, ...overrides.map((override) => override.rules ?? {})].flatMap((entry) =>
    Object.keys(entry),
  );

const ours = new Set([react, reactNative].flatMap(rulesOf));
const upstream = new Set(rulesOf(nkzw).map(canonical));
const undecided = [...upstream].filter((name) => !ours.has(name) && !(name in REJECTED));

console.log(
  undecided.length === 0
    ? 'No new nkzw rules.'
    : `New nkzw rules to decide on:\n${undecided.join('\n')}`,
);
process.exitCode = undecided.length === 0 ? 0 : 1;
