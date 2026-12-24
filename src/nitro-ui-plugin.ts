import type { Context, ESTree, Plugin, Visitor } from '@oxlint/plugins';

type Node = ESTree.Node;

const COLOR_PROP = /^(?:background|color|colors|\w+Color)$/u;
const SHORT_HEX = /^0x[\da-f]{1,6}$/iu;
const SUBSCRIBE = /^addOn\w+Listener$/u;
const EVENT_PROP = /^on[A-Z]/u;
const RETURNS_STYLES = /^(?:create|map|select|useMemo)$/u;
const PUBLIC_KEY = 'NITRO_PUBLIC_';

type Variable = NonNullable<ReturnType<Context['sourceCode']['getScope']>['variables'][number]>;
type Create = (report: (node: Node) => void, context: Context) => Visitor;

const isNitroUi = (source: string) => source.startsWith('nitro-ui-');
const isLocal = (source: string) => /^(?:\.|~|#|@\/)/u.test(source);

const usesNitroUi = ({ sourceCode }: Context) =>
  sourceCode.ast.body.some(
    (node) => node.type === 'ImportDeclaration' && isNitroUi(node.source.value),
  );

const rule = (message: string, create: Create, isActive = usesNitroUi) => ({
  meta: { messages: { found: message } },
  create: (context: Context) =>
    isActive(context)
      ? create((node) => {
          context.report({ messageId: 'found', node });
        }, context)
      : {},
});

const nameOf = (node: Node) => {
  if (node.type === 'Identifier' || node.type === 'JSXIdentifier') return node.name;
  return node.type === 'Literal' && typeof node.value === 'string' ? node.value : undefined;
};

const calleeName = ({ callee }: ESTree.CallExpression) =>
  callee.type === 'MemberExpression' ? nameOf(callee.property) : nameOf(callee);

const findVariable = ({ sourceCode }: Context, node: Node, name: string) => {
  let scope: ReturnType<typeof sourceCode.getScope> | null = sourceCode.getScope(node);
  while (scope) {
    const variable = scope.set.get(name);
    if (variable) return variable;
    scope = scope.upper;
  }
  return undefined;
};

const rootOf = (node: Node): Node => {
  if (node.type === 'MemberExpression') return rootOf(node.object);
  if (node.type === 'JSXMemberExpression') return rootOf(node.object);
  if (node.type === 'CallExpression' || node.type === 'NewExpression') return rootOf(node.callee);
  if (node.type === 'AwaitExpression') return rootOf(node.argument);
  if (node.type === 'ChainExpression' || node.type === 'TSNonNullExpression') {
    return rootOf(node.expression);
  }
  return node;
};

const memoizedValue = (init: Node): Node => {
  if (init.type !== 'CallExpression' || !/^use(?:Memo|State)$/u.test(calleeName(init) ?? '')) {
    return init;
  }
  const [create] = init.arguments;
  return create?.type === 'ArrowFunctionExpression' ? create.body : init;
};

const importSource = (context: Context, node: Node, depth = 0): string | undefined => {
  const root = rootOf(node);
  const name = nameOf(root);
  const definition = name ? findVariable(context, root, name)?.defs[0] : undefined;
  if (definition?.parent?.type === 'ImportDeclaration') return definition.parent.source.value;
  const { node: declaration } = definition ?? {};
  if (depth > 4 || declaration?.type !== 'VariableDeclarator' || !declaration.init) {
    return undefined;
  }
  return importSource(context, memoizedValue(declaration.init), depth + 1);
};

const isFromOtherCode = (context: Context, node: Node) => {
  const source = importSource(context, node);
  return source !== undefined && source !== 'react' && !isNitroUi(source);
};

const discardedCall = (context: Context, { expression }: ESTree.ExpressionStatement) => {
  const call = expression.type === 'ChainExpression' ? expression.expression : expression;
  if (call.type !== 'CallExpression' || call.callee.type !== 'MemberExpression') return undefined;
  if (call.callee.computed || isFromOtherCode(context, call.callee.object)) return undefined;
  return { count: call.arguments.length, method: nameOf(call.callee.property) ?? '' };
};

const isProcessEnv = (node: Node | null) =>
  node?.type === 'MemberExpression' &&
  nameOf(node.object) === 'process' &&
  nameOf(node.property) === 'env';

const isBuiltPublicKey = (key: Node) => {
  if (key.type === 'TemplateLiteral') {
    return key.expressions.length > 0 && key.quasis[0]?.value.raw.startsWith(PUBLIC_KEY) === true;
  }
  return key.type === 'BinaryExpression' && nameOf(key.left)?.startsWith(PUBLIC_KEY) === true;
};

const shortHexColors = (value: Node | null): Array<Node> => {
  if (value?.type === 'JSXExpressionContainer') return shortHexColors(value.expression);
  if (value?.type === 'ArrayExpression') return value.elements.flatMap(shortHexColors);
  if (value?.type === 'ConditionalExpression') {
    return [value.consequent, value.alternate].flatMap(shortHexColors);
  }
  const isShort =
    value?.type === 'Literal' && typeof value.value === 'number' && SHORT_HEX.test(value.raw ?? '');
  return isShort ? [value] : [];
};

const isUiElement = (context: Context, attribute: Node) => {
  if (attribute.parent?.type !== 'JSXOpeningElement') return false;
  const source = importSource(context, attribute.parent.name);
  return source === undefined || isNitroUi(source) || isLocal(source);
};

const isUsedInUi = (context: Context, variable: Variable) =>
  variable.references.some(({ identifier }) => isInUi(context, identifier, false));

const isInUi = (context: Context, start: Node, canFollow = true): boolean => {
  for (let node: Node | null = start; node; node = node.parent) {
    if (node.type === 'JSXAttribute' && EVENT_PROP.test(nameOf(node.name) ?? '')) return false;
    if (node.type === 'JSXAttribute' || node.type === 'JSXSpreadAttribute') {
      return isUiElement(context, node);
    }
    if (node.type === 'CallExpression' && !RETURNS_STYLES.test(calleeName(node) ?? ''))
      return false;
    if (canFollow && node.type === 'VariableDeclarator') {
      return context.sourceCode
        .getDeclaredVariables(node)
        .some((variable) => isUsedInUi(context, variable));
    }
  }
  return false;
};

const reportShortHex = (report: (node: Node) => void, name: Node, value: Node | null) => {
  if (!COLOR_PROP.test(nameOf(name) ?? '')) return;
  for (const color of shortHexColors(value)) report(color);
};

const plugin: Plugin = {
  meta: { name: 'nitro-ui' },
  rules: {
    'no-dynamic-public-env': rule(
      'This value is `undefined` at runtime, because the build replaces only full expressions. Write `process.env.NITRO_PUBLIC_NAME`.',
      (report) => ({
        MemberExpression(node) {
          if (node.computed && isProcessEnv(node.object) && isBuiltPublicKey(node.property)) {
            report(node);
          }
        },
        VariableDeclarator({ id, init }) {
          if (id.type !== 'ObjectPattern' || !isProcessEnv(init)) return;
          for (const property of id.properties) {
            if (property.type === 'Property' && nameOf(property.key)?.startsWith(PUBLIC_KEY)) {
              report(property);
            }
          }
        },
      }),
      () => true,
    ),
    'no-ios-symbol-on-android': rule(
      'Android throws for an SF Symbol. Use `Platform.select` with a Material Symbol or an image for Android, or move the code to an `.ios.tsx` file.',
      (report, context) => ({
        JSXAttribute(node) {
          const { name, value } = node;
          if (!isUiElement(context, node)) return;
          if (nameOf(name) !== 'image' || value?.type !== 'JSXExpressionContainer') return;
          const { expression } = value;
          if (expression.type !== 'ObjectExpression') return;
          const symbol = expression.properties.find(
            (property) => property.type === 'Property' && nameOf(property.key) === 'sfSymbol',
          );
          if (symbol) report(symbol);
        },
      }),
    ),
    'no-lost-subscription': rule(
      'This listener is never removed. Keep the subscription and call its `remove()`, for example in the cleanup of the effect.',
      (report, context) => ({
        ExpressionStatement(node) {
          const { method = '' } = discardedCall(context, node) ?? {};
          if (SUBSCRIBE.test(method) && method !== 'addOnClosedListener') report(node);
        },
      }),
    ),
    'no-short-hex-color': rule(
      'NitroUI reads a color number as `0xRRGGBBAA`, so this number gives a wrong color and opacity. Add the opacity, for example `0xff0000ff`.',
      (report, context) => ({
        JSXAttribute(node) {
          if (isUiElement(context, node)) reportShortHex(report, node.name, node.value);
        },
        Property(node) {
          if (isInUi(context, node)) reportShortHex(report, node.key, node.value);
        },
      }),
    ),
    'no-unstarted-animation': rule(
      'This animation never runs. Call `startAnimation()` on the animator that `animate()` returns.',
      (report, context) => ({
        ExpressionStatement(node) {
          const { count = 0, method = '' } = discardedCall(context, node) ?? {};
          if (count > 2 && /^animate(?:Spring)?$/u.test(method)) report(node);
        },
      }),
    ),
  },
};

export default plugin;
