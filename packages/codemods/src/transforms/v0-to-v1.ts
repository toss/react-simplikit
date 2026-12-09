import j, { type API, type ASTNode, type ASTPath, type FileInfo } from 'jscodeshift';

import { MOBILE_PACKAGE_NAME, ROOT_PACKAGE_NAME } from './utils/constants.ts';
import { applySplices, lineOf, parseSource, spanOf, type Splice } from './utils/source.ts';

type OptionChange = {
  index: number;
  renames: Record<string, string>;
  edges?: true;
  // v0 typed the forwarded value, `useDebouncedCallback<string>`; v1 types the function.
  valueType?: true;
};

const OPTION_CHANGES: Record<string, OptionChange> = {
  useAvoidKeyboard: { index: 0, renames: { transitionDuration: 'transitionDurationMs' } },
  useDebouncedCallback: { index: 0, renames: { onChange: 'callback', timeThreshold: 'debounceMs' }, valueType: true },
  useDoubleClick: { index: 0, renames: { click: 'onClick', doubleClick: 'onDoubleClick', delay: 'delayMs' } },
  useImpressionRef: { index: 0, renames: { timeThreshold: 'timeThresholdMs' } },
  useThrottle: { index: 2, renames: {}, edges: true },
  useThrottledCallback: {
    index: 0,
    renames: { onChange: 'callback', timeThreshold: 'throttleMs' },
    edges: true,
    valueType: true,
  },
};

type ArgumentChange = {
  // The v0 positional argument that v1 takes as this key of its options object.
  index: number;
  key: string;
  // Keys renamed in the v0 options object that followed it.
  renames?: Record<string, string>;
};

const ARGUMENT_CHANGES: Record<string, ArgumentChange> = {
  useConditionalEffect: { index: 2, key: 'condition' },
  useDebouncedValue: { index: 1, key: 'debounceMs' },
  useInputState: { index: 1, key: 'transformValue' },
  useIntersectionObserver: { index: 0, key: 'onIntersect' },
  useLongPress: { index: 0, key: 'onLongPress', renames: { delay: 'delayMs' } },
  useOutsideClickEffect: { index: 1, key: 'onOutsideClick' },
  usePreservedCallback: { index: 0, key: 'callback' },
  usePreservedReference: { index: 1, key: 'equalityFn' },
  usePrevious: { index: 1, key: 'equalityFn' },
  useThrottledValue: { index: 1, key: 'throttleMs' },
};

const TUPLE_ACTIONS: Record<string, string[]> = {
  useBooleanState: ['setTrue', 'setFalse', 'toggle'],
  useStorageState: ['setValue', 'refresh'],
};

const COUNTER_KEYS = new Set(['count', 'increment', 'decrement', 'reset', 'setCount']);

const CHANGED_EXPORTS = new Set([
  ...Object.keys(OPTION_CHANGES),
  ...Object.keys(ARGUMENT_CHANGES),
  ...Object.keys(TUPLE_ACTIONS),
  'useCounter',
  'useInterval',
  'useTimeout',
  'subscribeKeyboardHeight',
  'ImpressionArea',
]);

const MOCK_CALLS = new Set(['vi.mock', 'vi.doMock', 'jest.mock', 'jest.doMock']);
const SPY_CALLS = new Set(['vi.spyOn', 'jest.spyOn']);

const TYPE_WRAPPERS = new Set(['TSAsExpression', 'TSSatisfiesExpression', 'TSTypeAssertion', 'TSNonNullExpression']);

type Node = ASTNode & { type: string };

// `value as Options` and `<Options>value` still pass the object literal underneath.
function unwrap(node: Node): Node {
  return TYPE_WRAPPERS.has(node.type) ? unwrap((node as Node & { expression: Node }).expression) : node;
}

export default function transform(file: FileInfo, api: API) {
  const code = file.source;

  if (!code.includes(ROOT_PACKAGE_NAME)) {
    return code;
  }

  const { root, comments } = parseSource(code, file.path);
  const splices: Splice[] = [];
  const names = new Map<string, string>();
  const namespaces = new Set<string>();

  function text(node: Node) {
    const { start, end } = spanOf(node);

    return code.slice(start, end);
  }

  function replace(start: number, end: number, value: string) {
    splices.push({ start, end, text: value });
  }

  function report(node: Node, message: string) {
    api.report(`line ${lineOf(code, spanOf(node).start)}: ${message}`);
  }

  // A node rebuilt from new text would drop the comments inside it, such as an `// eslint-disable-next-line`.
  function containsComment(node: Node) {
    const { start, end } = spanOf(node);

    return comments.some(comment => comment.start >= start && comment.end <= end);
  }

  [
    ...root.find(j.ImportDeclaration, { source: { value: MOBILE_PACKAGE_NAME } }).nodes(),
    ...root
      .find(j.CallExpression, { callee: { name: 'require' }, arguments: [{ value: MOBILE_PACKAGE_NAME }] })
      .nodes(),
  ].forEach(node => {
    report(node, `This file still imports ${MOBILE_PACKAGE_NAME}. Run mobile-to-root first, then run v0-to-v1 again.`);
  });

  root.find(j.ImportDeclaration, { source: { value: ROOT_PACKAGE_NAME } }).forEach(({ node }) => {
    if (node.importKind === 'type') {
      return;
    }

    node.specifiers?.forEach(specifier => {
      const local = String(specifier.local?.name);

      if (specifier.type === 'ImportSpecifier') {
        names.set(local, text(specifier.imported));
      } else {
        namespaces.add(local);
      }
    });
  });

  const requireCall = { callee: { name: 'require' }, arguments: [{ value: ROOT_PACKAGE_NAME }] };

  root.find(j.VariableDeclarator, { id: { type: 'Identifier' }, init: requireCall }).forEach(({ node }) => {
    namespaces.add(text(node.id));
  });

  root
    .find(j.TSImportEqualsDeclaration, { moduleReference: { expression: { value: ROOT_PACKAGE_NAME } } })
    .forEach(({ node }) => {
      report(node, '`import ... = require()` is not followed. Migrate the calls made through it by hand.');
    });

  root
    .find(j.VariableDeclarator, { id: { type: 'ObjectPattern' }, init: requireCall })
    .find(j.ObjectProperty, { key: { type: 'Identifier' }, value: { type: 'Identifier' } })
    .forEach(({ node }) => {
      names.set(text(node.value), text(node.key));
    });

  root.find(j.ExportNamedDeclaration).forEach(({ node }) => {
    const fromPackage = node.source?.value === ROOT_PACKAGE_NAME;

    if (node.source != null && !fromPackage) {
      return;
    }

    const reExportsChanged = node.specifiers?.some(specifier => {
      const local = text(specifier).split(/\s/)[0];

      return (
        specifier.type === 'ExportNamespaceSpecifier' ||
        CHANGED_EXPORTS.has(fromPackage ? local : (names.get(local) ?? '')) ||
        (!fromPackage && namespaces.has(local))
      );
    });

    if (reExportsChanged === true) {
      report(
        node,
        'This file re-exports react-simplikit APIs that changed in v1. Files importing them from here are not migrated; update those by hand.'
      );
    }
  });

  root
    .find(j.ExportDefaultDeclaration, { declaration: { type: 'Identifier' } })
    .filter(({ node }) => CHANGED_EXPORTS.has(names.get(text(node.declaration)) ?? ''))
    .forEach(({ node }) => {
      report(
        node,
        'This file re-exports react-simplikit APIs that changed in v1. Files importing them from here are not migrated; update those by hand.'
      );
    });

  root
    .find(j.CallExpression)
    .filter(({ node }) => {
      const callee = text(node.callee);
      const [target, member] = node.arguments.map(argument => text(argument)).concat('', '');
      const mocksPackage = MOCK_CALLS.has(callee) && target.slice(1, -1) === ROOT_PACKAGE_NAME;
      const spiesOnChanged =
        SPY_CALLS.has(callee) && namespaces.has(target) && CHANGED_EXPORTS.has(member.slice(1, -1));

      return mocksPackage || spiesOnChanged;
    })
    .forEach(({ node }) => {
      report(
        node,
        'This test mocks react-simplikit. Mocked return values and options of APIs that changed in v1 are not migrated; update them by hand.'
      );
    });

  root.find(j.ExportAllDeclaration, { source: { value: ROOT_PACKAGE_NAME } }).forEach(({ node }) => {
    report(
      node,
      'This file re-exports all of react-simplikit. Files importing from here are not migrated; update those by hand.'
    );
  });

  if (names.size === 0 && namespaces.size === 0) {
    return code;
  }

  // `useCounter`, `simplikit.useCounter` or `<simplikit.ImpressionArea>`, as long as the import binds the
  // name and no local shadows it.
  function exportedName(path: ASTPath, node: Node) {
    const [first, second, ...rest] = text(node).replace(/\s/g, '').split('.');
    if (second !== undefined && (rest.length > 0 || !namespaces.has(first))) {
      return undefined;
    }

    const exported = second ?? names.get(first);
    return exported !== undefined && path.scope.lookup(first)?.isGlobal === true ? exported : undefined;
  }

  // The expression a name was declared with, such as `{ delay: 1000 }` for `const options = { delay: 1000 }`,
  // with the path it sits on, so a name inside it is looked up where it was written.
  function initOf(path: ASTPath, node: Node): ASTPath<Node> | undefined {
    if (!j.Identifier.check(node)) {
      return undefined;
    }

    const declarator = path.scope.lookup(node.name)?.getBindings()[node.name]?.[0]?.parent;

    return j.VariableDeclarator.check(declarator?.node) && declarator.node.init != null
      ? declarator.get('init')
      : undefined;
  }

  // v0's useInterval took a number or an options object, so anything that cannot hold an object is a delay.
  function isNumber(path: ASTPath, node: Node, seen = new Set<Node>()): boolean {
    if (['NumericLiteral', 'UnaryExpression', 'BinaryExpression'].includes(node.type)) {
      return true;
    }

    const init = initOf(path, node);

    if (init === undefined || seen.has(init.node)) {
      return false;
    }

    seen.add(init.node);

    return isNumber(init, unwrap(init.node), seen);
  }

  function renameOptions(hook: string, change: OptionChange, argument: Node) {
    const options = unwrap(argument);

    if (!j.ObjectExpression.check(options)) {
      const renames = Object.entries(change.renames).map(([from, to]) => `${from} to ${to}`);
      const edges = change.edges === true ? ['edges to leading and trailing'] : [];

      report(
        argument,
        `${hook}: the options are not an object literal, so they were not migrated. Change ${[...renames, ...edges].join(', ')} by hand.`
      );
      return;
    }

    options.properties.forEach(property => {
      if (!('key' in property)) {
        report(property, `${hook}: keys inside this spread are not migrated. Check them by hand.`);
        return;
      }

      if (property.computed === true) {
        report(property, `${hook}: computed keys are not migrated. Check this one by hand.`);
        return;
      }

      const { key } = property;
      const name = j.StringLiteral.check(key) ? key.value : text(key);

      if (name === 'edges' && change.edges === true) {
        const edgesValue = 'value' in property && unwrap(property.value);
        const edges = j.ArrayExpression.check(edgesValue) ? edgesValue.elements : [undefined];

        if (
          !edges.every(
            edge => j.StringLiteral.check(edge) && (edge.value === 'leading' || edge.value === 'trailing')
          ) ||
          containsComment(property)
        ) {
          report(
            property,
            `${hook}: \`edges\` is not a plain array of 'leading' and 'trailing' strings. Replace it with \`leading\` and \`trailing\` by hand.`
          );
          return;
        }

        const has = (edge: string) => edges.some(element => j.StringLiteral.check(element) && element.value === edge);

        replace(
          spanOf(property).start,
          spanOf(property).end,
          `leading: ${has('leading')}, trailing: ${has('trailing')}`
        );
        return;
      }

      const renamed = change.renames[name];

      if (renamed === undefined) {
        return;
      }

      if (property.type === 'ObjectProperty' && property.shorthand === true) {
        replace(spanOf(property).start, spanOf(property).end, `${renamed}: ${name}`);
        return;
      }

      const quote = j.StringLiteral.check(key) ? text(key).charAt(0) : '';

      replace(spanOf(key).start, spanOf(key).end, `${quote}${renamed}${quote}`);
    });
  }

  // Babel's spans leave out parentheses, and the separator edits would drop a comment, so either one is left
  // for a person.
  function hasPlainSeparator(
    hook: string,
    callback: Node,
    delay: Node,
    fix = `Rewrite the call as ${hook}({ ... }) by hand.`
  ) {
    if (/^\s*,\s*$/.test(code.slice(spanOf(callback).end, spanOf(delay).start))) {
      return true;
    }

    report(callback, `${hook}: a comment or parentheses sit between the arguments. ${fix}`);

    return false;
  }

  // A v0 callback, delay or comparer is never an object literal, nor a name declared as one.
  function holdsObject(path: ASTPath, node: Node) {
    const init = initOf(path, unwrap(node));

    return (
      j.ObjectExpression.check(unwrap(node)) || (init !== undefined && j.ObjectExpression.check(unwrap(init.node)))
    );
  }

  // Leaves the callback where it is, so edits inside it still line up.
  function wrapInOptions(callback: Node, callbackKey: string, delay: Node | undefined) {
    const { start, end } = spanOf(callback);

    replace(start, start, `{ ${callbackKey}: `);

    if (delay === undefined) {
      replace(end, end, ' }');
      return;
    }

    replace(end, spanOf(delay).start, ', delayMs: ');
    replace(spanOf(delay).end, spanOf(delay).end, ' }');
  }

  // useInterval(fn, 1000)               → useInterval({ onTick: fn, delayMs: 1000 })
  // useInterval(fn, { delay: 1000, … }) → useInterval({ onTick: fn, delayMs: 1000, … })
  function migrateInterval(path: ASTPath, args: Node[]) {
    const [callback, delay] = args;

    // v1 takes one options object.
    if (callback === undefined || delay === undefined || !hasPlainSeparator('useInterval', callback, delay)) {
      return;
    }

    const options = unwrap(delay);

    if (j.ObjectExpression.check(options) && options !== delay) {
      report(
        delay,
        'useInterval: the options object sits inside parentheses or a type assertion. Rewrite the call as useInterval({ onTick, delayMs, ... }) by hand.'
      );
      return;
    }

    if (j.ObjectExpression.check(options)) {
      const brace = spanOf(options).start;
      const afterBrace = code.slice(brace + 1);
      const space = afterBrace.slice(0, afterBrace.length - afterBrace.trimStart().length);

      replace(spanOf(callback).start, spanOf(callback).start, `{${space}onTick: `);
      replace(spanOf(callback).end, brace + 1, space === '' ? ', ' : ',');
      renameOptions('useInterval', { index: 1, renames: { delay: 'delayMs' } }, delay);
      return;
    }

    if (!isNumber(path, options)) {
      report(
        delay,
        'useInterval: the second argument may be a delay or an options object. Rewrite the call as useInterval({ onTick, delayMs, ... }) by hand.'
      );
      return;
    }

    wrapInOptions(callback, 'onTick', delay);
  }

  // useTimeout(fn, 1000) → useTimeout({ onTimeout: fn, delayMs: 1000 })
  function migrateTimeout(path: ASTPath, args: Node[]) {
    const [callback, delay] = args;

    if (callback === undefined) {
      return;
    }

    // v1 takes one options object.
    if (
      (delay === undefined && holdsObject(path, callback)) ||
      (delay !== undefined && !hasPlainSeparator('useTimeout', callback, delay))
    ) {
      return;
    }

    wrapInOptions(callback, 'onTimeout', delay);
  }

  // usePrevious(user, isSameUser)          → usePrevious(user, { equalityFn: isSameUser })
  // useLongPress(open, { delay: 800 })     → useLongPress({ onLongPress: open, delayMs: 800 })
  // useDebouncedValue(query, 300, options) → useDebouncedValue(query, { debounceMs: 300, ...options })
  function moveIntoOptions(path: ASTPath, hook: string, { index, key, renames }: ArgumentChange, args: Node[]) {
    const moved = args[index];
    const options = args[index + 1];

    // v1 passes the options object in this place.
    if (moved === undefined || holdsObject(path, moved)) {
      return;
    }

    const { start, end } = spanOf(moved);
    const entry = j.Identifier.check(moved) && moved.name === key ? '' : `${key}: `;
    const renamed = Object.entries(renames ?? {}).map(([from, to]) => ` and change ${from} to ${to}`);
    const fix = `Move ${key} into the options object${renamed.join('')} by hand.`;

    if (options === undefined) {
      replace(start, start, `{ ${entry}`);
      replace(end, end, ' }');
      return;
    }

    if (!hasPlainSeparator(hook, moved, options, fix)) {
      return;
    }

    if (j.ObjectExpression.check(options)) {
      const brace = spanOf(options).start;
      const afterBrace = code.slice(brace + 1);
      const space = afterBrace.slice(0, afterBrace.length - afterBrace.trimStart().length);

      replace(start, start, `{${space}${entry}`);
      replace(end, brace + 1, space === '' ? ', ' : ',');

      if (renames !== undefined) {
        renameOptions(hook, { index: index + 1, renames }, options);
      }
      return;
    }

    if (renames !== undefined) {
      report(options, `${hook}: the options are not an object literal, so this call was not migrated. ${fix}`);
      return;
    }

    replace(start, start, `{ ${entry}`);
    replace(end, spanOf(options).start, ', ...');
    replace(spanOf(options).end, spanOf(options).end, ' }');
  }

  function declaratorOf(path: ASTPath, hook: string) {
    const declarator = path.parent?.node;

    if (j.VariableDeclarator.check(declarator) && declarator.init === path.node) {
      const { id } = declarator;

      if (!('typeAnnotation' in id) || id.typeAnnotation == null) {
        return id;
      }
    }

    report(path.node, `${hook} now returns [value, actions]. Update the code reading its return value by hand.`);

    return undefined;
  }

  function readsActions(path: ASTPath, name: string, keys: string[]) {
    const sameBinding = (reader: ASTPath) => reader.scope.lookup(name) === path.scope;
    const members = j(path.scope.path)
      .find(j.MemberExpression, { object: { name } })
      .filter(member => sameBinding(member) && keys.includes(text(member.node.property).replace(/['"`]/g, '')));
    const patterns = j(path.scope.path)
      .find(j.VariableDeclarator, { init: { name } })
      .filter(
        declarator =>
          sameBinding(declarator) &&
          j.ObjectPattern.check(declarator.node.id) &&
          declarator.node.id.properties.some(property => 'key' in property && keys.includes(text(property.key)))
      );

    return members.size() + patterns.size() > 0;
  }

  // const [open, setTrue, , toggle] = useBooleanState() → const [open, { setTrue, toggle }] = useBooleanState()
  function migrateTuple(path: ASTPath, hook: string) {
    const id = declaratorOf(path, hook);
    const keys = TUPLE_ACTIONS[hook];

    if (id === undefined) {
      return;
    }

    if (!j.ArrayPattern.check(id)) {
      report(id, `${hook} now returns [value, actions]. Update the code reading its return value by hand.`);
      return;
    }

    const [value, ...actions] = id.elements;
    const [first] = actions;

    // `[value]` and `[value, { ... }]` read the same in v1. `[value, actions]` is v1 only when this scope reads an
    // action off that binding, as in `actions.toggle()` or `const { toggle } = actions`; a v0 setter has no such key.
    if (
      first === undefined ||
      (actions.length === 1 &&
        (j.ObjectPattern.check(first) || (j.Identifier.check(first) && readsActions(path, first.name, keys))))
    ) {
      return;
    }

    const properties: string[] = [];

    for (const [index, element] of actions.entries()) {
      const key = keys[index];

      if (element === null) {
        continue;
      }

      if (!j.Identifier.check(element) || key === undefined) {
        report(element, `${hook} now returns [value, actions]. Rewrite this destructuring by hand.`);
        return;
      }

      properties.push(element.name === key ? key : `${key}: ${element.name}`);
    }

    if (containsComment(id)) {
      report(id, `${hook} now returns [value, actions]. This destructuring holds a comment, so rewrite it by hand.`);
      return;
    }

    replace(spanOf(id).start, spanOf(id).end, `[${value === null ? '' : text(value)}, { ${properties.join(', ')} }]`);
  }

  // const { count, increment } = useCounter() → const [count, { increment }] = useCounter()
  function migrateCounter(path: ASTPath) {
    const id = declaratorOf(path, 'useCounter');

    if (id === undefined || j.ArrayPattern.check(id)) {
      return;
    }

    if (!j.ObjectPattern.check(id)) {
      report(id, 'useCounter now returns [count, actions]. Update the code reading its return value by hand.');
      return;
    }

    let count = '';
    const actions: string[] = [];

    for (const property of id.properties) {
      if (property.type === 'RestElement' && count === '') {
        report(
          property,
          'useCounter: in v1 this rest element no longer holds count. Rewrite this destructuring by hand.'
        );
        return;
      }

      if (property.type === 'RestElement') {
        actions.push(text(property));
        continue;
      }

      if (
        property.type !== 'ObjectProperty' ||
        property.computed === true ||
        !j.Identifier.check(property.key) ||
        !j.Identifier.check(property.value) ||
        !COUNTER_KEYS.has(property.key.name)
      ) {
        report(property, 'useCounter now returns [count, actions]. Rewrite this destructuring by hand.');
        return;
      }

      const { key, value } = property;

      if (key.name === 'count') {
        count = value.name;
      } else {
        actions.push(key.name === value.name ? key.name : `${key.name}: ${value.name}`);
      }
    }

    if (containsComment(id)) {
      report(id, 'useCounter now returns [count, actions]. This destructuring holds a comment, so rewrite it by hand.');
      return;
    }

    replace(
      spanOf(id).start,
      spanOf(id).end,
      actions.length === 0 ? `[${count}]` : `[${count}, { ${actions.join(', ')} }]`
    );
  }

  const CALL_MIGRATIONS: Record<string, (path: ASTPath, args: Node[]) => void> = {
    useInterval: migrateInterval,
    useTimeout: migrateTimeout,
    useCounter: migrateCounter,
    useBooleanState: path => migrateTuple(path, 'useBooleanState'),
    useStorageState: path => migrateTuple(path, 'useStorageState'),
    subscribeKeyboardHeight: (path, [options]) => {
      const object = options !== undefined && unwrap(options);
      const setsImmediate =
        j.ObjectExpression.check(object) &&
        object.properties.some(
          property =>
            'key' in property &&
            (j.StringLiteral.check(property.key) ? property.key.value : text(property.key)) === 'immediate'
        );

      if (!setsImmediate) {
        report(
          path.node,
          'subscribeKeyboardHeight now calls back right after subscribing. Pass `immediate: false` to keep the v0 behavior.'
        );
      }
    },
  };

  root.find(j.CallExpression).forEach(path => {
    const hook = exportedName(path, path.node.callee);

    if (hook === undefined || !CHANGED_EXPORTS.has(hook)) {
      return;
    }

    const args = path.node.arguments as Node[];

    if (args.some(arg => arg.type === 'SpreadElement')) {
      report(path.node, `${hook}: spread arguments are not migrated. Update this call by hand.`);
      return;
    }

    const argumentChange = ARGUMENT_CHANGES[hook];

    if (argumentChange !== undefined) {
      moveIntoOptions(path, hook, argumentChange, args);
      return;
    }

    const change = OPTION_CHANGES[hook];

    if (change === undefined) {
      CALL_MIGRATIONS[hook]?.(path, args);
      return;
    }

    const argument = args[change.index];
    const { typeParameters } = path.node;
    const valueType = typeParameters?.params[0];

    if (argument !== undefined) {
      renameOptions(hook, change, argument);
    }

    if (
      change.valueType === true &&
      typeParameters != null &&
      valueType !== undefined &&
      !j.TSFunctionType.check(valueType)
    ) {
      replace(spanOf(typeParameters).start, spanOf(typeParameters).end, `<(value: ${text(valueType)}) => void>`);
    }
  });

  root.find(j.JSXOpeningElement).forEach(path => {
    if (exportedName(path, path.node.name) !== 'ImpressionArea') {
      return;
    }

    path.node.attributes?.forEach(attribute => {
      if (attribute.type === 'JSXSpreadAttribute') {
        report(
          attribute,
          'ImpressionArea: a `timeThreshold` inside these spread props is not renamed. Check it by hand.'
        );
        return;
      }

      if (attribute.name.name === 'timeThreshold') {
        replace(spanOf(attribute.name).start, spanOf(attribute.name).end, 'timeThresholdMs');
      }
    });
  });

  return applySplices(code, splices);
}
