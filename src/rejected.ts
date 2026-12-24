const STYLE = 'Style only.';
const HERMES = 'Not a fit for all runtimes, such as Hermes.';

export const REJECTED: Record<string, string> = {
  '@nkzw/no-instanceof': 'agent-device turned it off.',
  curly: `${STYLE} agent-device turned it off.`,
  'import/no-namespace': `${STYLE} agent-device turned it off, and React Native Testing Library uses import * as React.`,
  'quality/no-array-filter-map': 'Asks for iterator helpers, which not all runtimes have.',
  'quality/no-conditional-empty-object-spread': `${STYLE} agent-device uses this pattern more than 2,000 times.`,
  'quality/no-known-value-widening': 'Cloudflare turned it off.',
  'quality/no-object-parameters': 'Cloudflare turned it off.',
  'typescript/array-type': `${STYLE} agent-device turned it off.`,
  'unicorn/consistent-function-scoping': 'agent-device turned it off.',
  'unicorn/numeric-separators-style': `${STYLE} agent-device turned it off.`,
  'unicorn/prefer-at':
    'Its fix adds undefined to the type, and needs lib es2022. Both can break the type check.',
  'unicorn/prefer-string-raw': STYLE,
  'unicorn/prefer-structured-clone': HERMES,
  'unicorn/prefer-top-level-await': HERMES,
};
