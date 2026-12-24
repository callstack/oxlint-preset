import type { Context, ESTree, Plugin, Visitor } from '@oxlint/plugins';

type Node = ESTree.Node;

const COLOR_PROP = /^(?:background|color|colors|\w+Color)$/u;
const SHORT_HEX = /^0x[\da-f]{1,6}$/iu;
const SUBSCRIBE = /^addOn\w+Listener$/u;
const PUBLIC_KEY = 'NITRO_PUBLIC_';

type Create = (report: (node: Node) => void) => Visitor;

const usesNitroUi = ({ sourceCode }: Context) =>
  sourceCode.ast.body.some(
    (node) => node.type === 'ImportDeclaration' && node.source.value.startsWith('nitro-ui-'),
  );

const rule = (message: string, create: Create, isActive = usesNitroUi) => ({
  meta: { messages: { found: message } },
  create: (context: Context) =>
    isActive(context)
      ? create((node) => {
          context.report({ messageId: 'found', node });
        })
      : {},
});

const nameOf = (node: Node) => {
  if (node.type === 'Identifier' || node.type === 'JSXIdentifier') return node.name;
  return node.type === 'Literal' && typeof node.value === 'string' ? node.value : undefined;
};

const discardedMethod = ({ expression }: ESTree.ExpressionStatement) => {
  const call = expression.type === 'ChainExpression' ? expression.expression : expression;
  if (call.type !== 'CallExpression' || call.callee.type !== 'MemberExpression') return undefined;
  return call.callee.computed ? undefined : nameOf(call.callee.property);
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
      (report) => ({
        JSXAttribute({ name, value }) {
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
      (report) => ({
        ExpressionStatement(node) {
          const method = discardedMethod(node) ?? '';
          if (SUBSCRIBE.test(method) && method !== 'addOnClosedListener') report(node);
        },
      }),
    ),
    'no-short-hex-color': rule(
      'NitroUI reads a color number as `0xRRGGBBAA`, so this number gives a wrong color and opacity. Add the opacity, for example `0xff0000ff`.',
      (report) => ({
        JSXAttribute({ name, value }) {
          reportShortHex(report, name, value);
        },
        Property({ key, value }) {
          reportShortHex(report, key, value);
        },
      }),
    ),
    'no-unstarted-animation': rule(
      'This animation never runs. Call `startAnimation()` on the animator that `animate()` returns.',
      (report) => ({
        ExpressionStatement(node) {
          const method = discardedMethod(node);
          if (method === 'animate' || method === 'animateSpring') report(node);
        },
      }),
    ),
  },
};

export default plugin;
