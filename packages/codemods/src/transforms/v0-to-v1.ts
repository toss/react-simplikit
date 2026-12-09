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

const MOCK_CALLS = new Set(
  ['mock', 'doMock', 'setMock', 'createMockFromModule', 'genMockFromModule', 'requireMock', 'importMock'].flatMap(
    method => [`vi.${method}`, `jest.${method}`]
  )
);
const SPY_CALLS = new Set(['vi.spyOn', 'jest.spyOn']);

const BLOCKS = new Set([
  'Program',
  'BlockStatement',
  'ForStatement',
  'ForInStatement',
  'ForOfStatement',
  'SwitchStatement',
  'CatchClause',
  'StaticBlock',
  'TSModuleBlock',
]);
// A `var` is declared for the whole function, module, static block or namespace around it.
const VAR_BLOCKS = new Set(['Program', 'StaticBlock', 'TSModuleBlock']);
const NAMESPACE = '*';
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
  // The identifier each import or `require` declared, with the export it names.
  const imports = new Map<unknown, string>();
  // The names of those identifiers. No other name needs a scope lookup.
  const locals = new Set<string>();

  // ast-types throws when it scans a `catch` that binds nothing, so it gets an empty name. The output is
  // spliced from the source text, never printed from this tree.
  root.find(j.CatchClause, { param: null }).forEach(({ node }) => {
    node.param = j.identifier('');
  });

  // Declarations the scopes jscodeshift builds leave out: the name of a class expression, a TypeScript parameter
  // property, anything declared in a class static block, and a `var` that reuses the name of a `catch` parameter.
  // shortcut: a default value inside a destructuring counts as declared too, which only leaves a call alone.
  const unscoped: ASTPath[] = [
    ...root.find(j.ClassExpression).paths(),
    ...root.find(j.StaticBlock).find(j.FunctionDeclaration).paths(),
    ...root.find(j.StaticBlock).find(j.ClassDeclaration).paths(),
  ]
    .map(path => path.get('id'))
    .concat(
      root
        .find(j.TSParameterProperty)
        .paths()
        .map(path => path.get('parameter'))
        .map(parameter => (j.AssignmentPattern.check(parameter.node) ? parameter.get('left') : parameter)),
      [...root.find(j.StaticBlock).paths(), ...root.find(j.CatchClause).paths()].flatMap(block =>
        j(block)
          .find(j.VariableDeclarator)
          .paths()
          .map(declarator => declarator.get('id'))
          .flatMap(id => (j.Identifier.check(id.node) ? [id] : j(id).find(j.Identifier).paths()))
          .filter(({ node, parent }) => !('key' in parent.node && parent.node.key === node))
      )
    );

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
    ...root.find(j.ExportAllDeclaration, { source: { value: MOBILE_PACKAGE_NAME } }).nodes(),
    ...root.find(j.ExportNamedDeclaration, { source: { value: MOBILE_PACKAGE_NAME } }).nodes(),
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
      imports.set(specifier.local, specifier.type === 'ImportSpecifier' ? text(specifier.imported) : NAMESPACE);
      locals.add(String(specifier.local?.name));
    });
  });

  const requireCall = { callee: { name: 'require' }, arguments: [{ value: ROOT_PACKAGE_NAME }] };

  root.find(j.VariableDeclarator, { init: requireCall }).forEach(({ node }) => {
    if (j.Identifier.check(node.id)) {
      imports.set(node.id, NAMESPACE);
      locals.add(node.id.name);
    }
  });

  root
    .find(j.TSImportEqualsDeclaration, { moduleReference: { expression: { value: ROOT_PACKAGE_NAME } } })
    .forEach(({ node }) => {
      report(node, '`import ... = require()` is not followed. Migrate the calls made through it by hand.');
    });

  root
    .find(j.CallExpression, { callee: { type: 'Import' }, arguments: [{ value: ROOT_PACKAGE_NAME }] })
    .filter(({ parent }) => !(j.CallExpression.check(parent.node) && MOCK_CALLS.has(text(parent.node.callee))))
    .forEach(({ node }) => {
      report(node, '`import()` is not followed. Migrate the calls made through it by hand.');
    });

  root
    .find(j.VariableDeclarator, { id: { type: 'ObjectPattern' }, init: requireCall })
    .find(j.ObjectProperty, { key: { type: 'Identifier' }, value: { type: 'Identifier' } })
    .forEach(({ node }) => {
      imports.set(node.value, text(node.key));
      locals.add(text(node.value));
    });

  root.find(j.ExportNamedDeclaration).forEach(path => {
    const { node } = path;
    const fromPackage = node.source?.value === ROOT_PACKAGE_NAME;

    if (node.source != null && !fromPackage) {
      return;
    }

    const reExportsChanged = node.specifiers?.some(specifier => {
      const local = text(specifier).split(/\s/)[0];
      const exported = fromPackage ? local : importOf(path, local);

      return (
        specifier.type === 'ExportNamespaceSpecifier' || exported === NAMESPACE || CHANGED_EXPORTS.has(exported ?? '')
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
    .filter(path => {
      const exported = importOf(path, text(path.node.declaration));

      return exported === NAMESPACE || CHANGED_EXPORTS.has(exported ?? '');
    })
    .forEach(({ node }) => {
      report(
        node,
        'This file re-exports react-simplikit APIs that changed in v1. Files importing them from here are not migrated; update those by hand.'
      );
    });

  root
    .find(j.CallExpression)
    .filter(path => {
      const { node } = path;
      const callee = text(node.callee);
      const [target, member] = node.arguments.map(argument => text(argument).replace(/\s/g, '')).concat('', '');
      const mocksPackage =
        MOCK_CALLS.has(callee) && target.replace(/^import\((.*)\)$/, '$1').slice(1, -1) === ROOT_PACKAGE_NAME;
      const spiesOnChanged =
        SPY_CALLS.has(callee) && importOf(path, target) === NAMESPACE && CHANGED_EXPORTS.has(member.slice(1, -1));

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

  if (imports.size === 0) {
    return code;
  }

  // The export a name stands for where it is read, or NAMESPACE for the whole package.
  function importOf(path: ASTPath, name: string) {
    return locals.has(name) ? imports.get(declarationOf(path, name)?.node) : undefined;
  }

  // `useCounter`, `simplikit.useCounter` or `<simplikit.ImpressionArea>`. A bare `simplikit` gives NAMESPACE,
  // which no migration is keyed by.
  function exportedName(path: ASTPath, node: Node) {
    const [first, second, ...rest] = text(node).replace(/\s/g, '').split('.');
    const imported = importOf(path, first);

    if (second === undefined) {
      return imported;
    }

    return imported === NAMESPACE && rest.length === 0 ? second : undefined;
  }

  function isInside(path: ASTPath, block: ASTPath) {
    for (let current: ASTPath | null = path; current != null; current = current.parent) {
      if (current.node === block.node) {
        return true;
      }
    }

    return false;
  }

  // The scopes jscodeshift builds put a `const` from a nested block on the enclosing function, so a
  // declaration only counts when the block it was written in holds the reference.
  function declarationOf(path: ASTPath, name: string) {
    const declared = unscoped.filter(binding => j.Identifier.check(binding.node) && binding.node.name === name);

    for (let scope = path.scope.lookup(name); scope != null; scope = scope.parent?.lookup(name)) {
      declared.push(...(scope.getBindings()[name] as ASTPath[]));
    }

    const visible = declared
      .map(binding => {
        const { parent } = binding;
        const isId = 'id' in parent.node && parent.node.id === binding.node;

        if (isId && (j.FunctionExpression.check(parent.node) || j.ClassExpression.check(parent.node))) {
          return { binding, block: parent };
        }

        let block: ASTPath = isId ? parent.parent : parent;
        let isVar = false;

        while (!(isVar ? VAR_BLOCKS : BLOCKS).has(block.node.type) && !j.Function.check(block.node)) {
          isVar ||= j.VariableDeclaration.check(block.node) && block.node.kind === 'var';
          block = block.parent;
        }

        return { binding, block };
      })
      .filter(({ block }) => isInside(path, block));

    return visible.find(({ block }) => visible.every(other => isInside(block, other.block)))?.binding;
  }

  // The expression a name was declared with, such as `{ delay: 1000 }` for `const options = { delay: 1000 }`,
  // with the path it sits on, so a name inside it is looked up where it was written.
  function initOf(path: ASTPath, node: Node): ASTPath<Node> | undefined {
    if (!j.Identifier.check(node)) {
      return undefined;
    }

    const declarator = declarationOf(path, node.name)?.parent;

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

    // A `let` may be given an options object later.
    if (init === undefined || seen.has(init.node) || init.parent.parent.node.kind !== 'const') {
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

      if (!Object.hasOwn(change.renames, name)) {
        return;
      }

      const renamed = change.renames[name];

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
    const own = declarationOf(path, name);
    const isAction = (key: Node) => keys.includes(text(key).replace(/['"`]/g, ''));

    return j(path.scope.path)
      .find(j.Identifier, { name })
      .some(reference => {
        if (declarationOf(reference, name) !== own) {
          return false;
        }

        let read: ASTPath = reference;

        while (TYPE_WRAPPERS.has(read.parent.node.type)) {
          read = read.parent;
        }

        const reader: Node = read.parent.node;

        if (j.MemberExpression.check(reader)) {
          return reader.object === read.node && isAction(reader.property);
        }

        const pattern =
          j.VariableDeclarator.check(reader) && reader.init === read.node
            ? reader.id
            : j.AssignmentExpression.check(reader) && reader.right === read.node && reader.left;

        return (
          j.ObjectPattern.check(pattern) &&
          pattern.properties.some(property => 'key' in property && isAction(property.key))
        );
      });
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
        !COUNTER_KEYS.has(property.key.name) ||
        // A tuple has one place for count, so a second name for it has nowhere to go.
        (property.key.name === 'count' && count !== '')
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

    // These three only change what the call returns, and subscribeKeyboardHeight only when it calls back.
    const readsArguments =
      !Object.hasOwn(TUPLE_ACTIONS, hook) && hook !== 'useCounter' && hook !== 'subscribeKeyboardHeight';

    if (readsArguments && args.some(arg => arg.type === 'SpreadElement')) {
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
    // Flow keeps the type arguments of a call under another name.
    const typeParameters = path.node.typeParameters ?? path.node.typeArguments;
    const valueType = typeParameters?.params[0];

    if (argument !== undefined) {
      renameOptions(hook, change, argument);
    }

    if (
      change.valueType !== true ||
      argument === undefined ||
      typeParameters == null ||
      valueType === undefined ||
      j.TSFunctionType.check(valueType) ||
      j.FunctionTypeAnnotation.check(valueType)
    ) {
      return;
    }

    const options = unwrap(argument);

    if (!j.ObjectExpression.check(options)) {
      report(
        typeParameters,
        `${hook}: the type argument now types the callback. If it types the value, change it to \`(value: ${text(valueType)}) => void\` by hand.`
      );
      return;
    }

    // Only a v0 call passes onChange, and only there does the type argument stand for the value.
    const passesOnChange = options.properties.some(
      property => 'key' in property && text(property.key).replace(/['"]/g, '') === 'onChange'
    );

    if (passesOnChange) {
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

  // `const alias = useTimeout`, `[close].map(useTimeout)` or `styled(ImpressionArea)`: whatever calls or renders the
  // value is out of reach. A name in a declaration, a key, a type, a JSX tag or an export is not such a read, and the export
  // is reported above.
  [...root.find(j.Identifier).paths(), ...root.find(j.MemberExpression).paths()].forEach(path => {
    const { node } = path;
    const parent: Node = path.parent.node;
    const hook = exportedName(path, node);
    const isNamed =
      (('key' in parent && parent.key === node) || ('property' in parent && parent.property === node)) &&
      !('computed' in parent && parent.computed === true);

    if (
      hook !== undefined &&
      CHANGED_EXPORTS.has(hook) &&
      !imports.has(node) &&
      !node.type.startsWith('JSX') &&
      !isNamed &&
      !('callee' in parent && parent.callee === node) &&
      !/^(Import|Export|TS)/.test(TYPE_WRAPPERS.has(parent.type) ? '' : parent.type)
    ) {
      report(
        node,
        `${hook} is used as a value here. Code that calls or renders it through this value is not migrated; update it by hand.`
      );
    }
  });

  return applySplices(code, splices);
}
