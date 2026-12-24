import type { ESTree, Plugin } from '@oxlint/plugins';

const nameOf = (specifier: ESTree.ImportSpecifier) =>
  specifier.imported.type === 'Identifier' ? specifier.imported.name : specifier.imported.value;

const plugin: Plugin = {
  meta: { name: '@nkzw' },
  rules: {
    'require-use-effect-arguments': {
      create(context) {
        const names = new Set<string>();
        return {
          CallExpression(node) {
            const name = context.sourceCode.getText(node.callee);
            if (!names.has(name) || node.arguments.length > 1) return;
            context.report({
              message: `${name} must be called with a second argument (dependency array).`,
              node,
            });
          },
          ImportDeclaration({ source, specifiers }) {
            if (source.value !== 'react') return;
            for (const specifier of specifiers) {
              if (specifier.type !== 'ImportSpecifier') {
                names.add(`${specifier.local.name}.useEffect`);
              } else if (nameOf(specifier) === 'useEffect') {
                names.add(specifier.local.name);
              }
            }
          },
        };
      },
    },
  },
};

export default plugin;
