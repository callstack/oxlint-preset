import type { Context, ESTree, Plugin } from '@oxlint/plugins';

type Node = ESTree.Node;
type Element = ESTree.JSXOpeningElement;
type Property = { name: string; value: Node };
type Check = (element: Element, report: (message: string) => void) => void;

const TOUCHABLES = new Set([
  'Pressable',
  'Touchable',
  'TouchableBounce',
  'TouchableHighlight',
  'TouchableNativeFeedback',
  'TouchableOpacity',
  'TouchableWithoutFeedback',
]);
const ROLES = new Set(
  `adjustable alert button checkbox combobox drawerlayout dropdownlist grid header
  horizontalscrollview iconmenu image imagebutton img keyboardkey link list menu menubar menuitem
  none pager progressbar radio radiogroup scrollbar scrollview search slidingdrawer spinbutton
  summary switch tab tabbar tablist text timer togglebutton toolbar viewgroup webview`.split(
    /\s+/u,
  ),
);
const STATES = new Set(['busy', 'checked', 'disabled', 'expanded', 'selected']);
const ACTIONS = new Set(['activate', 'decrement', 'escape', 'increment', 'longpress', 'magicTap']);
const LABELS = [
  'accessibilityActions',
  'accessibilityLabel',
  'accessibilityRole',
  'accessible',
  'role',
];

const elementName = ({ name }: Element) => (name.type === 'JSXIdentifier' ? name.name : undefined);

const isTouchable = (element: Element) => TOUCHABLES.has(elementName(element) ?? '');

const findProp = ({ attributes }: Element, name: string) =>
  attributes.find(
    (attribute) =>
      attribute.type === 'JSXAttribute' &&
      attribute.name.type === 'JSXIdentifier' &&
      attribute.name.name === name,
  );

const hasProp = (element: Element, name: string) => findProp(element, name) !== undefined;

const propValue = (element: Element, name: string): Node | undefined => {
  const prop = findProp(element, name);
  if (prop?.type !== 'JSXAttribute' || !prop.value) return undefined;
  const value = prop.value.type === 'JSXExpressionContainer' ? prop.value.expression : prop.value;
  return value.type === 'TSAsExpression' || value.type === 'TSSatisfiesExpression'
    ? value.expression
    : value;
};

const isLiteral = (node: Node | undefined): node is Extract<Node, { type: 'Literal' }> =>
  node?.type === 'Literal';

const propertiesOf = ({ properties }: ESTree.ObjectExpression): Array<Property> =>
  properties.flatMap((property) => {
    if (property.type !== 'Property' || property.computed) return [];
    const { key, value } = property;
    if (key.type === 'Identifier') return [{ name: key.name, value }];
    return isLiteral(key) ? [{ name: String(key.value), value }] : [];
  });

const hasUnknownKeys = (object: ESTree.ObjectExpression) =>
  propertiesOf(object).length < object.properties.length;

const isAccessible = (element: Element) => {
  if (!hasProp(element, 'accessible')) return false;
  const value = propValue(element, 'accessible');
  return value === undefined || (isLiteral(value) && value.value === true);
};

const hasPressableChild = (node: Node): boolean => {
  if (node.type !== 'JSXElement' && node.type !== 'JSXFragment') return false;
  return node.children.some(
    (child) =>
      (child.type === 'JSXElement' &&
        (isTouchable(child.openingElement) || elementName(child.openingElement) === 'Button')) ||
      hasPressableChild(child),
  );
};

const checkProps: Check = (element, report) => {
  const old = ['accessibilityTraits', 'accessibilityComponentType'].filter((name) =>
    hasProp(element, name),
  );
  const isComplete = old.length === 2 && !hasProp(element, 'accessibilityRole');
  const accessible = propValue(element, 'accessible');
  const isHidden = isLiteral(accessible) && accessible.value === false;
  if (!isTouchable(element) || old.length === 0 || isComplete || isHidden) return;
  report(
    `<${elementName(element) ?? ''}> must only have either the accessibilityRole prop or both accessibilityTraits and accessibilityComponentType props set`,
  );
};

const checkAction = (action: Node | null, report: (message: string) => void) => {
  if (action?.type !== 'ObjectExpression' || hasUnknownKeys(action)) return;
  const properties = propertiesOf(action);
  const name = properties.find((property) => property.name === 'name')?.value;
  const label = properties.find((property) => property.name === 'label')?.value;
  if (!name) {
    report('accessibilityActions: action missing name');
  } else if (isLiteral(name) && !label && !ACTIONS.has(String(name.value))) {
    report(`accessibilityActions: custom action "${String(name.value)}" missing label`);
  }
  if (properties.some((property) => property.name !== 'name' && property.name !== 'label')) {
    report('accessibilityActions: an action contains unrecognised keys');
  }
};

const checkActions: Check = (element, report) => {
  const hasActions = hasProp(element, 'accessibilityActions');
  const hasHandler = hasProp(element, 'onAccessibilityAction');
  if (hasActions !== hasHandler) {
    report(
      hasActions
        ? 'accessibilityActions: has accessibilityActions but onAccessibilityAction is not a function'
        : 'accessibilityActions: has onAccessibilityAction function but no accessibilityActions Array',
    );
  }
  if (!hasActions || !hasHandler) return;
  if (isLiteral(propValue(element, 'onAccessibilityAction'))) {
    report(
      'accessibilityActions: has accessibilityActions but onAccessibilityAction is not a function',
    );
  }
  const actions = propValue(element, 'accessibilityActions');
  if (isLiteral(actions) || actions?.type === 'ObjectExpression') {
    report('accessibilityActions: value must be an Array');
  } else if (actions?.type === 'ArrayExpression') {
    if (actions.elements.length === 0) report('accessibilityActions: Array cannot be empty');
    for (const action of actions.elements) checkAction(action, report);
  }
};

const checkRole: Check = (element, report) => {
  const role = propValue(element, 'accessibilityRole');
  if (isLiteral(role) && !ROLES.has(String(role.value))) {
    report('accessibilityRole must be one of defined values');
  }
};

const checkStateValue = ({ name, value }: Property, report: (message: string) => void) => {
  if (!STATES.has(name)) {
    report(`accessibilityState object: "${name}" is not a valid key`);
  } else if (isLiteral(value) && typeof value.value !== 'boolean') {
    if (name !== 'checked') {
      report(`accessibilityState object: "${name}" value is not a boolean`);
    } else if (value.value !== 'mixed') {
      report(`accessibilityState object: "checked" value is not either a boolean or 'mixed'`);
    }
  }
};

const checkState: Check = (element, report) => {
  const state = propValue(element, 'accessibilityState');
  if (isLiteral(state) || state?.type === 'ArrayExpression') {
    report('accessibilityState must be an object');
  } else if (state?.type === 'ObjectExpression') {
    for (const property of propertiesOf(state)) checkStateValue(property, report);
  }
};

const checkRange = (object: ESTree.ObjectExpression, report: (message: string) => void) => {
  const properties = propertiesOf(object);
  for (const key of hasUnknownKeys(object) ? [] : ['min', 'max', 'now']) {
    if (!properties.some(({ name }) => name === key)) {
      report(`accessibilityValue object is missing ${key} value`);
    }
  }
  for (const { name, value } of properties) {
    if (isLiteral(value) && typeof value.value !== 'number') {
      report(`accessibilityValue ${name} value must be an integer`);
    }
  }
};

const checkValue: Check = (element, report) => {
  const object = propValue(element, 'accessibilityValue');
  if (isLiteral(object)) report('accessibilityValue must be an object');
  if (object?.type !== 'ObjectExpression') return;
  const properties = propertiesOf(object);
  const text = properties.find(({ name }) => name === 'text')?.value;
  if (!text) {
    checkRange(object, report);
    return;
  }
  if (properties.length > 1) {
    report('accessibilityValue object must only contain either min, now, max *or* text');
  }
  if (isLiteral(text) && typeof text.value !== 'string') {
    report('accessibilityValue text value must be a string');
  }
};

const rule = (check: Check) => ({
  create: (context: Context) => ({
    JSXOpeningElement(node: Element) {
      check(node, (message) => {
        context.report({ message, node });
      });
    },
  }),
});

const plugin: Plugin = {
  meta: { name: 'react-native-a11y' },
  rules: {
    'has-accessibility-props': rule(checkProps),
    'has-valid-accessibility-actions': rule(checkActions),
    'has-valid-accessibility-descriptors': {
      create: (context) => ({
        JSXOpeningElement(node) {
          const canPress = isTouchable(node);
          if (!canPress && elementName(node) !== 'TextInput') return;
          if (node.attributes.some(({ type }) => type === 'JSXSpreadAttribute')) return;
          if (LABELS.some((name) => hasProp(node, name))) return;
          context.report({
            fix: (fixer) =>
              canPress ? fixer.insertTextAfter(node.name, ' accessibilityRole="button"') : null,
            message:
              'Missing a11y props. Expected one of: accessibilityRole OR role OR BOTH accessibilityLabel + accessibilityHint OR BOTH accessibilityActions + onAccessibilityAction',
            node,
          });
        },
      }),
      meta: { fixable: 'code' },
    },
    'has-valid-accessibility-role': rule(checkRole),
    'has-valid-accessibility-state': rule(checkState),
    'has-valid-accessibility-value': rule(checkValue),
    'no-nested-touchables': rule((element, report) => {
      if (isAccessible(element) && hasPressableChild(element.parent)) {
        report('Elements with accessible={true} must not have any clickable elements inside');
      }
    }),
  },
};

export default plugin;
