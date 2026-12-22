import j, {
  type API,
  type ASTNode,
  type ASTPath,
  type CallExpression,
  type FileInfo,
  type ObjectExpression,
} from 'jscodeshift';
import semver from 'semver';

import { MOBILE_PACKAGE_NAME, ROOT_PACKAGE_NAME } from './utils/constants.ts';
import { applySplices, lineOf, parseSource, spanOf, type Splice } from './utils/source.ts';

type OptionChange = {
  index: number;
  renames: Record<string, string>;
  edges?: true;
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
  index: number;
  key: string;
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

const IMPRESSION_AREA_CHANGE: OptionChange = { index: 0, renames: { timeThreshold: 'timeThresholdMs' } };

const SHARED_EVENT_KEYS = new Set([
  'bubbles',
  'cancelable',
  'currentTarget',
  'defaultPrevented',
  'eventPhase',
  'isTrusted',
  'preventDefault',
  'stopPropagation',
  'target',
  'timeStamp',
  'type',
]);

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
const VAR_BLOCKS = new Set(['Program', 'StaticBlock', 'TSModuleBlock']);
const NAMESPACE = '*';
const REEXPORT_MESSAGE =
  'This file re-exports react-simplikit APIs that changed in v1. Files importing them from here are not migrated; update those by hand.';
const JSON_TYPES = new Set([
  'Array',
  'Exclude',
  'Extract',
  'NonNullable',
  'Omit',
  'Partial',
  'Pick',
  'Readonly',
  'ReadonlyArray',
  'Record',
  'Required',
]);
const TYPE_WRAPPERS = new Set(['TSAsExpression', 'TSSatisfiesExpression', 'TSTypeAssertion', 'TSNonNullExpression']);

type Node = ASTNode & { type: string };

function unwrap(node: Node): Node {
  return TYPE_WRAPPERS.has(node.type) ? unwrap((node as Node & { expression: Node }).expression) : node;
}

export default function transform(file: FileInfo, api: API, { from }: { from?: string } = {}) {
  const code = file.source;
  const eol = code.includes('\r\n') ? '\r\n' : '\n';

  if (!code.includes(ROOT_PACKAGE_NAME)) {
    return code;
  }

  const { root, comments } = parseSource(code, file.path);
  const isTypeScript = /\.[mc]?tsx?$/.test(file.path);
  const splices: Splice[] = [];
  const imports = new Map<unknown, string>();
  const locals = new Set<string>();

  root.find(j.CatchClause, { param: null }).forEach(({ node }) => {
    node.param = j.identifier('');
  });

  const unscoped: ASTPath[] = [
    ...root.find(j.ClassExpression).paths(),
    ...root.find(j.StaticBlock).find(j.FunctionDeclaration).paths(),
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

  function isUpgradingFromBefore(version: string) {
    return from !== undefined && semver.lt(from, version);
  }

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

  function keyName(key: Node) {
    return j.StringLiteral.check(key) ? key.value : text(key);
  }

  function containsComment(node: Node) {
    const { start, end } = spanOf(node);

    return comments.some(comment => comment.start >= start && comment.end <= end);
  }

  function returnedValues(fn: Node): Node[] {
    if (j.ArrowFunctionExpression.check(fn) && !j.BlockStatement.check(fn.body)) {
      return [unwrap(fn.body)];
    }

    return j(fn)
      .find(j.ReturnStatement)
      .filter(path => {
        let owner: ASTPath = path.parent;

        while (!j.Function.check(owner.node)) {
          owner = owner.parent;
        }

        return owner.node === fn;
      })
      .nodes()
      .map(({ argument }) => unwrap(argument ?? j.identifier('undefined')));
  }

  function tupleMockEdits(hook: string, tuple: Node): Splice[] | undefined {
    if (!j.ArrayExpression.check(tuple) || containsComment(tuple)) {
      return undefined;
    }

    const [value, ...actions] = tuple.elements;
    const keys = TUPLE_ACTIONS[hook];

    if (actions.length > keys.length || tuple.elements.some(element => element?.type === 'SpreadElement')) {
      return undefined;
    }

    if (actions.length === 0 || (actions.length === 1 && j.ObjectExpression.check(actions[0]))) {
      return [];
    }

    const properties = actions.flatMap((action, index) => {
      if (action === null) {
        return [];
      }

      return text(action) === keys[index] ? [keys[index]] : [`${keys[index]}: ${text(action)}`];
    });

    return [{ ...spanOf(tuple), text: `[${value === null ? '' : text(value)}, { ${properties.join(', ')} }]` }];
  }

  function mockEdits(name: string, mock: Node): Splice[] | undefined {
    const changesReturn = Object.hasOwn(TUPLE_ACTIONS, name) || name === 'useCounter';

    if (
      name === 'useIntersectionObserver' &&
      isUpgradingFromBefore('0.3.0') &&
      !(
        j.Function.check(mock) &&
        returnedValues(mock).every(value => j.Function.check(value) || /^(vi|jest)\.fn\(/.test(text(value)))
      )
    ) {
      return undefined;
    }

    if (/^(vi|jest)\.fn\(\)$/.test(text(mock))) {
      return changesReturn ? undefined : [];
    }

    if (!j.Function.check(mock) || name === 'useCounter') {
      return undefined;
    }

    if (changesReturn && mock.returnType != null) {
      return undefined;
    }

    if (changesReturn) {
      const edits = returnedValues(mock).map(value => tupleMockEdits(name, value));

      return edits.length > 0 && edits.every(edit => edit !== undefined) ? edits.flat() : undefined;
    }

    const change = name === 'ImpressionArea' ? IMPRESSION_AREA_CHANGE : OPTION_CHANGES[name];
    const index = (change ?? ARGUMENT_CHANGES[name])?.index ?? 0;
    const param = mock.params[index];

    if (mock.params.some(({ type }) => type === 'RestElement')) {
      return undefined;
    }

    if (param === undefined) {
      return [];
    }

    if (name === 'usePreservedCallback' && j.ObjectPattern.check(param)) {
      return [];
    }

    if (name === 'usePreservedCallback' && j.Identifier.check(param)) {
      const { start, end } = spanOf(param);
      const annotation = param.typeAnnotation == null ? '' : text(param.typeAnnotation).replace(/^:\s*/, '');
      const pattern = param.name === 'callback' ? '{ callback }' : `{ callback: ${param.name} }`;
      const typed = annotation === '' ? pattern : `${pattern}: { callback: ${annotation} }`;
      const hasParentheses = code.slice(spanOf(mock).start, start).includes('(');

      return [{ start, end, text: hasParentheses ? typed : `(${typed})` }];
    }

    const readsOnlyKeptKeys =
      change !== undefined &&
      j.ObjectPattern.check(param) &&
      param.properties.every(
        property =>
          'key' in property &&
          property.computed !== true &&
          !Object.hasOwn(change.renames, keyName(property.key)) &&
          keyName(property.key) !== 'edges'
      );

    return readsOnlyKeptKeys ? [] : undefined;
  }

  function migrateMock(callee: string, factory: Node | undefined) {
    if (!/\.(mock|doMock)$/.test(callee) || !j.Function.check(factory)) {
      return false;
    }

    const [exported, ...others] = returnedValues(factory);

    if (!j.ObjectExpression.check(exported) || others.length > 0) {
      return false;
    }

    const edits = exported.properties.map(property => {
      if (property.type === 'SpreadElement') {
        const { argument } = property;
        const declared = j.Identifier.check(argument)
          ? j(factory)
              .find(j.VariableDeclarator, { id: { name: argument.name } })
              .nodes()
          : [];

        return [argument, ...declared].some(node => /\b(importOriginal|importActual|requireActual)\b/.test(text(node)))
          ? []
          : undefined;
      }

      if (!('key' in property) || property.computed === true) {
        return undefined;
      }

      const name = keyName(property.key);

      return CHANGED_EXPORTS.has(name) ? mockEdits(name, 'value' in property ? unwrap(property.value) : property) : [];
    });

    if (!edits.every(edit => edit !== undefined)) {
      return false;
    }

    splices.push(...edits.flat());

    return true;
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
      report(node, REEXPORT_MESSAGE);
    }
  });

  [...root.find(j.ExportDefaultDeclaration).paths(), ...root.find(j.TSExportAssignment).paths()]
    .filter(path => {
      const value = 'declaration' in path.node ? path.node.declaration : path.node.expression;
      const exported =
        j.Identifier.check(value) || j.MemberExpression.check(value) ? exportedName(path, value) : undefined;

      return exported === NAMESPACE || CHANGED_EXPORTS.has(exported ?? '');
    })
    .forEach(({ node }) => {
      report(node, REEXPORT_MESSAGE);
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

      return spiesOnChanged || (mocksPackage && !migrateMock(callee, node.arguments[1]));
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
    return applySplices(code, splices);
  }

  function importOf(path: ASTPath, name: string) {
    return locals.has(name) ? imports.get(declarationOf(path, name)?.node) : undefined;
  }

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

  function initOf(path: ASTPath, node: Node): ASTPath<Node> | undefined {
    if (!j.Identifier.check(node)) {
      return undefined;
    }

    const declarator = declarationOf(path, node.name)?.parent;

    return j.VariableDeclarator.check(declarator?.node) && declarator.node.init != null
      ? declarator.get('init')
      : undefined;
  }

  function isNumber(path: ASTPath, node: Node, seen = new Set<Node>()): boolean {
    if (['NumericLiteral', 'UnaryExpression', 'BinaryExpression'].includes(node.type)) {
      return true;
    }

    const init = initOf(path, node);

    if (init === undefined || seen.has(init.node) || init.parent.parent.node.kind !== 'const') {
      return false;
    }

    seen.add(init.node);

    return isNumber(init, unwrap(init.node), seen);
  }

  function isBoolean(path: ASTPath, node: Node): boolean {
    if (j.LogicalExpression.check(node)) {
      return isBoolean(path, unwrap(node.left)) && isBoolean(path, unwrap(node.right));
    }

    const init = initOf(path, node);

    if (init !== undefined && init.parent.parent.node.kind === 'const') {
      return !j.Identifier.check(init.node) && isBoolean(init, unwrap(init.node));
    }

    return (
      j.BooleanLiteral.check(node) ||
      (j.UnaryExpression.check(node) && node.operator === '!') ||
      (j.BinaryExpression.check(node) && /^([=!]==?|[<>]=?|in|instanceof)$/.test(node.operator))
    );
  }

  function isStateSetter({ node, parent }: ASTPath) {
    const declarator: Node | undefined = parent.parent?.node;

    return (
      j.ArrayPattern.check(parent.node) &&
      parent.node.elements[1] === node &&
      j.VariableDeclarator.check(declarator) &&
      j.CallExpression.check(declarator.init) &&
      /^(React\.)?useState$/.test(text(declarator.init.callee))
    );
  }

  function isStable(path: ASTPath, node: Node): boolean {
    const binding = j.Identifier.check(node) ? declarationOf(path, node.name) : undefined;

    if (binding === undefined) {
      return false;
    }

    const { parent } = binding;
    const isId = 'id' in parent.node && parent.node.id === binding.node;
    const isModuleLevel = j(isId ? parent : binding).closest(j.Function).length === 0;
    const init = initOf(path, node);
    const call = init !== undefined && unwrap(init.node);

    if (isModuleLevel || isStateSetter(binding)) {
      return true;
    }

    if (init === undefined || !j.CallExpression.check(call)) {
      return false;
    }

    const deps = call.arguments[1];

    return (
      exportedName(path, call.callee) === 'usePreservedCallback' ||
      /^(React\.)?useRef$/.test(text(call.callee)) ||
      (/^(React\.)?use(Callback|Memo)$/.test(text(call.callee)) &&
        j.ArrayExpression.check(deps) &&
        deps.elements.every(dep => dep !== null && isStable(init, dep)))
    );
  }

  function onlySetsOwnState(callback: ASTPath) {
    return (
      j.Function.check(callback.node) &&
      j(callback).find(j.Function).length === 0 &&
      j(callback)
        .find(j.Identifier)
        .every(reference => {
          const { node, parent } = reference;

          if (/^TS/.test(parent.node.type)) {
            return true;
          }

          if (
            ('property' in parent.node && parent.node.property === node) ||
            ('key' in parent.node && parent.node.key === node)
          ) {
            return node.name === 'isIntersecting';
          }

          const binding = declarationOf(reference, node.name);

          return (
            binding !== undefined &&
            (isInside(binding, callback) ||
              (isStateSetter(binding) &&
                root
                  .find(j.Identifier, { name: node.name })
                  .every(
                    other =>
                      other.node === binding.node ||
                      isInside(other, callback) ||
                      declarationOf(other, node.name)?.node !== binding.node
                  )))
          );
        })
    );
  }

  function isDelay(path: ASTPath, node: Node) {
    if (isNumber(path, node)) {
      return true;
    }

    const binding = isTypeScript && j.Identifier.check(node) ? declarationOf(path, node.name) : undefined;

    if (binding === undefined) {
      return false;
    }

    const parent: Node = binding.parent.node;
    const pattern: Node | undefined = binding.parent.parent?.node;
    const patternType = j.ObjectPattern.check(pattern) ? pattern.typeAnnotation?.typeAnnotation : undefined;

    return (
      (j.TSTypeLiteral.check(patternType) &&
        patternType.members.some(
          member =>
            j.TSPropertySignature.check(member) &&
            'key' in parent &&
            keyName(member.key) === keyName(parent.key) &&
            member.typeAnnotation?.typeAnnotation?.type === 'TSNumberKeyword'
        )) ||
      parent.type === 'ImportSpecifier' ||
      parent.type === 'ImportDefaultSpecifier' ||
      (j.AssignmentPattern.check(parent) && parent.right.type === 'NumericLiteral') ||
      (j.Identifier.check(binding.node) &&
        binding.node.typeAnnotation?.typeAnnotation?.type === 'TSNumberKeyword' &&
        j.Function.check(parent))
    );
  }

  function restExcludes(path: ASTPath, node: Node, keys: string[]) {
    const rest = j.Identifier.check(node) ? declarationOf(path, node.name)?.parent : undefined;
    const pattern: Node | undefined = rest?.node.type === 'RestElement' ? rest.parent.node : undefined;

    return (
      j.ObjectPattern.check(pattern) &&
      keys.every(key => pattern.properties.some(property => 'key' in property && keyName(property.key) === key))
    );
  }

  function isPlainReference(node: Node): boolean {
    if (j.MemberExpression.check(node) || j.OptionalMemberExpression.check(node)) {
      return node.computed !== true && isPlainReference(node.object);
    }

    return j.Identifier.check(node);
  }

  function renameOptions(path: ASTPath, hook: string, change: OptionChange, argument: Node) {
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
        const changed = [...Object.keys(change.renames), ...(change.edges === true ? ['edges'] : [])];

        if ('argument' in property && restExcludes(path, property.argument, changed)) {
          return;
        }

        report(property, `${hook}: keys inside this spread are not migrated. Check them by hand.`);
        return;
      }

      if (property.computed === true) {
        report(property, `${hook}: computed keys are not migrated. Check this one by hand.`);
        return;
      }

      const { key } = property;
      const name = keyName(key);

      if (name === 'edges' && change.edges === true) {
        const passed = 'value' in property ? property.value : property;
        const declared = initOf(path, passed)?.node;
        const isLiteralTyped = declared !== undefined && /\bas const\b/.test(text(declared));
        const edgesValue = unwrap(isLiteralTyped ? declared : passed);
        const edges = j.ArrayExpression.check(edgesValue)
          ? edgesValue.elements.map(edge => edge && unwrap(edge))
          : [undefined];

        if (isPlainReference(passed) && !isLiteralTyped && !containsComment(property)) {
          const value = text(passed);

          replace(
            spanOf(property).start,
            spanOf(property).end,
            `leading: ${value}?.includes('leading') ?? true, trailing: ${value}?.includes('trailing') ?? true`
          );
          return;
        }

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

  function holdsObject(path: ASTPath, node: Node) {
    const init = initOf(path, unwrap(node));

    return (
      j.ObjectExpression.check(unwrap(node)) || (init !== undefined && j.ObjectExpression.check(unwrap(init.node)))
    );
  }

  function prependToOptions(moved: Node, options: Node, entry: string) {
    const brace = spanOf(options).start;
    const afterBrace = code.slice(brace + 1);
    const space = afterBrace.slice(0, afterBrace.length - afterBrace.trimStart().length);

    replace(spanOf(moved).start, spanOf(moved).start, `{${space}${entry}`);
    replace(spanOf(moved).end, brace + 1, space === '' ? ', ' : ',');
  }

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

  function keepImmediateOnEnable(path: ASTPath, options: ObjectExpression) {
    const [immediate, enabled] = ['immediate', 'enabled'].map(name =>
      options.properties.find(property => 'key' in property && keyName(property.key) === name)
    );

    if (immediate === undefined || !('value' in immediate) || enabled === undefined || !('value' in enabled)) {
      return;
    }

    const isImmediate = text(immediate.value);
    const isEnabled = unwrap(enabled.value);

    if (isImmediate === 'false' || isImmediate === text(enabled.value)) {
      return;
    }

    if (/\buse[A-Z]\w*[(<]/.test(`${isImmediate} ${text(isEnabled)}`)) {
      report(
        immediate,
        'useInterval: v1 runs the immediate call only the first time `enabled` turns on. Keep the hook results in variables and pass `enabled` to `immediate` too.'
      );
      return;
    }

    const wrap = (node: Node) => (isPlainReference(node) ? text(node) : `(${text(node)})`);
    const isOn = isBoolean(path, isEnabled);

    if (isImmediate === 'true') {
      replace(
        spanOf(immediate).start,
        spanOf(immediate).end,
        `immediate: ${isOn ? text(isEnabled) : `${wrap(isEnabled)} !== false`}`
      );
      return;
    }

    replace(
      spanOf(immediate).start,
      spanOf(immediate).end,
      `immediate: ${wrap(isEnabled)}${isOn ? '' : ' !== false'} && ${wrap(immediate.value)}`
    );
  }

  function migrateInterval(path: ASTPath, args: Node[]) {
    const [callback, delay] = args;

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
      prependToOptions(callback, options, 'onTick: ');
      renameOptions(path, 'useInterval', { index: 1, renames: { delay: 'delayMs' } }, delay);

      if (isUpgradingFromBefore('0.0.51')) {
        keepImmediateOnEnable(path, options);
      }
      return;
    }

    if (!isDelay(path, options)) {
      report(
        delay,
        'useInterval: the second argument may be a delay or an options object. Rewrite the call as useInterval({ onTick, delayMs, ... }) by hand.'
      );
      return;
    }

    wrapInOptions(callback, 'onTick', delay);
  }

  function migrateTimeout(path: ASTPath, args: Node[]) {
    const [callback, delay] = args;

    if (callback === undefined) {
      return;
    }

    if (
      (delay === undefined && holdsObject(path, callback)) ||
      (delay !== undefined && !hasPlainSeparator('useTimeout', callback, delay))
    ) {
      return;
    }

    wrapInOptions(callback, 'onTimeout', delay);
  }

  function moveIntoOptions(path: ASTPath, hook: string, { index, key, renames }: ArgumentChange, args: Node[]) {
    const moved = args[index];
    const options = args[index + 1];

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
      prependToOptions(moved, options, entry);

      if (renames !== undefined) {
        renameOptions(path, hook, { index: index + 1, renames }, options);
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

  function keepObservingEachRender(path: ASTPath<CallExpression>, options: Node) {
    const isBound = j.MemberExpression.check(path.parent.node) && text(path.parent.node.property) === 'bind';

    if (isBound || isStable(path, options) || onlySetsOwnState(path.get('arguments', 0))) {
      return;
    }

    if (!holdsObject(path, options)) {
      report(
        options,
        'useIntersectionObserver: v1 compares the options by value, so a new options object no longer observes the element again. Check that the callback does not rely on it.'
      );
      return;
    }

    const { end } = spanOf(path.node);

    replace(end, end, '.bind(null /* observe again on every render, as in v0 */)');
  }

  let effect = '';
  const usedNames = new Set(
    root
      .find(j.Identifier)
      .nodes()
      .map(({ name }) => name)
  );

  function importEffect() {
    const declarations = root.find(j.ImportDeclaration).nodes();
    const specifiers = declarations
      .filter(({ source, importKind }) => source.value === 'react' && importKind !== 'type')
      .flatMap(({ specifiers = [] }) => specifiers);
    const imported = specifiers.find(
      specifier => specifier.type === 'ImportSpecifier' && specifier.imported.name === 'useEffect'
    );
    const named = specifiers.findLast(specifier => specifier.type === 'ImportSpecifier');
    const whole = specifiers.find(specifier => specifier.type !== 'ImportSpecifier');

    if (imported !== undefined) {
      return String(imported.local?.name);
    }

    if (named !== undefined) {
      replace(spanOf(named).end, spanOf(named).end, ', useEffect');
      return 'useEffect';
    }

    if (whole !== undefined) {
      return `${whole.local?.name}.useEffect`;
    }

    const [required] = root
      .find(j.VariableDeclarator, { init: { callee: { name: 'require' }, arguments: [{ value: 'react' }] } })
      .filter(path => j.Program.check(path.parent.parent.node))
      .nodes();

    if (required !== undefined && j.ObjectPattern.check(required.id)) {
      const property = required.id.properties.find(
        property => 'key' in property && 'value' in property && keyName(property.key) === 'useEffect'
      );

      if (property !== undefined && 'value' in property) {
        return text(property.value);
      }

      replace(spanOf(required.id).start + 1, spanOf(required.id).start + 1, ' useEffect,');
      return 'useEffect';
    }

    if (required !== undefined) {
      return `${text(required.id)}.useEffect`;
    }

    const [first] = root.find(j.Program).get().node.body;
    const statement =
      declarations.length === 0 ? `const { useEffect } = require('react');` : `import { useEffect } from 'react';`;

    replace(spanOf(first).start, spanOf(first).start, `${statement}${eol}`);

    return 'useEffect';
  }

  function keepImmediateOnCallbackChange(path: ASTPath<CallExpression>, [callback, options]: Node[]) {
    const properties = j.ObjectExpression.check(options) ? options.properties : [];
    const [property] = properties;
    const immediate =
      properties.length === 1 && 'value' in property && keyName(property.key) === 'immediate'
        ? text(property.value)
        : undefined;

    if (
      options === undefined ||
      text(options).replace(/\s/g, '') === '{}' ||
      immediate === 'false' ||
      isStable(path, callback) ||
      onlySetsOwnState(path.get('arguments', 0))
    ) {
      return;
    }

    const statement: ASTPath = path.parent;
    const outer = spanOf(statement.node);
    const { start, end } = spanOf(callback);

    if (
      immediate !== 'true' ||
      !j.ExpressionStatement.check(statement.node) ||
      !j.BlockStatement.check(statement.parent.node) ||
      comments.some(
        comment =>
          comment.start >= outer.start && comment.end <= outer.end && !(comment.start >= start && comment.end <= end)
      )
    ) {
      report(
        path.node,
        'useVisibilityEvent: with `immediate`, v1 calls back once on mount and not again when the callback changes. If the callback must run again, call it from a `useEffect` that depends on it.'
      );
      return;
    }

    effect ||= importEffect();

    const indent = code.slice(code.lastIndexOf('\n', outer.start) + 1, outer.start).replace(/\S.*/, '');
    const isNamed = j.Identifier.check(callback) && !isTypeScript;
    let name = isNamed ? callback.name : 'handleVisibilityChange';

    for (let count = 2; !isNamed && usedNames.has(name); count++) {
      name = `handleVisibilityChange${count}`;
    }

    usedNames.add(name);

    const calls = [
      `${text(path.node.callee)}(${name});`,
      `${effect}(() => {`,
      `  ${name}(document.visibilityState);`,
      `}, [${name}]);`,
    ].join(`${eol}${indent}`);

    if (isNamed) {
      replace(outer.start, outer.end, calls);
      return;
    }

    const type = isTypeScript ? ': (state: DocumentVisibilityState) => void' : '';

    replace(outer.start, start, `const ${name}${type} = `);
    replace(end, outer.end, `;${eol}${indent}${calls}`);
  }

  function mayHoldNonJson(node: Node, seen = new Set<string>()): boolean {
    const holdsNonJson = [
      j.TSAnyKeyword,
      j.TSUnknownKeyword,
      j.TSObjectKeyword,
      j.TSFunctionType,
      j.TSMethodSignature,
      j.TSTypeQuery,
      j.TSImportType,
    ].some(type => j(node).find<ASTNode>(type).length > 0);
    const holdsUndefinedItem = [
      ...j(node).find(j.TSArrayType).paths(),
      ...j(node).find(j.TSTupleType).paths(),
      ...j(node)
        .find(j.TSTypeReference)
        .paths()
        .filter(({ node: { typeName } }) => /^(Readonly)?Array$/.test(text(typeName))),
    ].some(items => j(items).find(j.TSUndefinedKeyword).length > 0);

    if (holdsNonJson || holdsUndefinedItem) {
      return true;
    }

    return [
      ...j(node)
        .find(j.TSTypeReference)
        .nodes()
        .map(({ typeName }) => text(typeName)),
      ...j(node)
        .find(j.TSExpressionWithTypeArguments)
        .nodes()
        .map(({ expression }) => text(expression)),
    ].some(name => {
      if (seen.has(name) || JSON_TYPES.has(name) || root.find(j.TSEnumDeclaration, { id: { name } }).length > 0) {
        return false;
      }

      seen.add(name);

      const declarations = [
        ...root.find(j.TSTypeAliasDeclaration, { id: { name } }).nodes(),
        ...root.find(j.TSInterfaceDeclaration, { id: { name } }).nodes(),
      ];

      return declarations.length === 0 || declarations.some(declaration => mayHoldNonJson(declaration, seen));
    });
  }

  function keepJsonCodec(path: ASTPath<CallExpression>, [key, options]: Node[]) {
    const types = path.node.typeParameters ?? path.node.typeArguments;

    if (types == null || key === undefined || !mayHoldNonJson(types)) {
      return;
    }

    const codec = 'serializer: JSON.stringify, deserializer: JSON.parse';

    if (options === undefined) {
      replace(spanOf(key).end, spanOf(key).end, `, { ${codec} }`);
      return;
    }

    const { start, end } = spanOf(options);

    if (!j.ObjectExpression.check(options)) {
      replace(start, start, `{ ${codec}, ...`);
      replace(end, end, ' }');
      return;
    }

    if (!options.properties.some(property => 'key' in property && /^(de)?serializer$/.test(keyName(property.key)))) {
      replace(start + 1, start + 1, options.properties.length === 0 ? ` ${codec} ` : ` ${codec},`);
    }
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

  function keepReturnedTuple(path: ASTPath, hook: string) {
    const statement: Node = path.parent.node;
    const isArrowBody = j.ArrowFunctionExpression.check(statement) && statement.body === path.node;
    const isReturned = j.ReturnStatement.check(statement) && j.BlockStatement.check(path.parent.parent.node);

    if (!isArrowBody && !isReturned) {
      return false;
    }

    let owner: ASTPath = path.parent;

    while (!j.Function.check(owner.node)) {
      owner = owner.parent;
    }

    const names = ['value', ...TUPLE_ACTIONS[hook]];
    const call = spanOf(path.node);
    const outer = spanOf(statement);
    const before = code.slice(outer.start, call.start);
    const after = code.slice(call.end, outer.end);
    const isPlain = isArrowBody
      ? /=>\s*$/.test(before) && after === ''
      : /^return\s+$/.test(before) && /^;?$/.test(after);
    const usesNames = j(owner)
      .find(j.Identifier)
      .some(({ node }) => names.includes(node.name));

    if (!isPlain || usesNames || ('returnType' in owner.node && owner.node.returnType != null)) {
      return false;
    }

    const line = code.slice(code.lastIndexOf('\n', outer.start) + 1);
    const indent = line.slice(0, line.length - line.trimStart().length) + (isArrowBody ? '  ' : '');
    const [value, ...actions] = names;
    const declaration = `const [${value}, { ${actions.join(', ')} }] = `;
    const result = `;${eol}${indent}return [${names.join(', ')}]${isTypeScript ? ' as const' : ''};`;

    if (isArrowBody) {
      replace(call.start, call.start, `{${eol}${indent}${declaration}`);
      replace(call.end, call.end, `${result}${eol}${indent.slice(2)}}`);
    } else {
      replace(outer.start, call.start, declaration);
      replace(call.end, outer.end, result);
    }

    return true;
  }

  function migrateTuple(path: ASTPath, hook: string) {
    if (keepReturnedTuple(path, hook)) {
      return;
    }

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

  function widenEventParameters(path: ASTPath, callback: Node | undefined) {
    const declarator: Node = path.parent.node;

    if (
      !j.Function.check(callback) ||
      !j.VariableDeclarator.check(declarator) ||
      !j.Identifier.check(declarator.id) ||
      j(path.scope.path).find(j.JSXAttribute).find(j.Identifier, { name: declarator.id.name }).length === 0 ||
      root.find(j.ImportSpecifier, { local: { name: 'Event' } }).length > 0
    ) {
      return;
    }

    callback.params.forEach(param => {
      const type = j.Identifier.check(param) ? param.typeAnnotation?.typeAnnotation : undefined;

      if (!j.Identifier.check(param) || type == null || text(type) !== 'Event') {
        return;
      }

      const reads = j(callback)
        .find(j.Identifier, { name: param.name })
        .filter(({ node }) => node !== param)
        .paths()
        .map(({ node, parent }) =>
          j.MemberExpression.check(parent.node) && parent.node.object === node ? text(parent.node.property) : ''
        );

      if (reads.length > 0 && reads.every(key => SHARED_EVENT_KEYS.has(key))) {
        const keys = [...new Set(reads)].map(key => `'${key}'`);

        replace(spanOf(type).start, spanOf(type).end, `Pick<Event, ${keys.join(' | ')}>`);
      }
    });
  }

  const CALL_MIGRATIONS: Record<string, (path: ASTPath<CallExpression>, args: Node[]) => void> = {
    useInterval: migrateInterval,
    useTimeout: migrateTimeout,
    useCounter: migrateCounter,
    useBooleanState: path => migrateTuple(path, 'useBooleanState'),
    useStorageState: (path, args) => {
      migrateTuple(path, 'useStorageState');
      keepJsonCodec(path, args);
    },
    subscribeKeyboardHeight: (path, [options]) => {
      const object = options !== undefined && unwrap(options);
      const setsImmediate =
        j.ObjectExpression.check(object) &&
        object.properties.some(property => 'key' in property && keyName(property.key) === 'immediate');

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

    if (hook === 'useThrottle' || hook === 'useDebounce') {
      widenEventParameters(path, path.node.arguments[0]);
    }

    const args = path.node.arguments as Node[];

    if (hook === 'useVisibilityEvent' && isUpgradingFromBefore('0.4.1')) {
      keepImmediateOnCallbackChange(path, args);
    }

    if (hook === undefined || !CHANGED_EXPORTS.has(hook)) {
      return;
    }

    const readsArguments =
      !Object.hasOwn(TUPLE_ACTIONS, hook) && hook !== 'useCounter' && hook !== 'subscribeKeyboardHeight';

    if (readsArguments && args.some(arg => arg.type === 'SpreadElement')) {
      report(path.node, `${hook}: spread arguments are not migrated. Update this call by hand.`);
      return;
    }

    if (readsArguments && args.some(arg => arg.type === 'SequenceExpression')) {
      report(path.node, `${hook}: comma expression arguments are not migrated. Update this call by hand.`);
      return;
    }

    const argumentChange = ARGUMENT_CHANGES[hook];

    if (argumentChange !== undefined) {
      moveIntoOptions(path, hook, argumentChange, args);

      if (hook === 'useIntersectionObserver' && args[1] !== undefined && isUpgradingFromBefore('0.3.0')) {
        keepObservingEachRender(path, args[1]);
      }
      return;
    }

    const change = OPTION_CHANGES[hook];

    if (change === undefined) {
      CALL_MIGRATIONS[hook]?.(path, args);
      return;
    }

    const argument = args[change.index];
    const typeParameters = path.node.typeParameters ?? path.node.typeArguments;
    const valueType = typeParameters?.params[0];

    if (argument !== undefined) {
      renameOptions(path, hook, change, argument);
    }

    if (
      change.valueType !== true ||
      argument === undefined ||
      typeParameters == null ||
      valueType === undefined ||
      j.TSFunctionType.check(valueType)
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

    const passesOnChange = options.properties.some(
      property => 'key' in property && keyName(property.key) === 'onChange'
    );

    if (passesOnChange) {
      replace(spanOf(typeParameters).start, spanOf(typeParameters).end, `<(value: ${text(valueType)}) => void>`);
    }
  });

  const styledAreas = new Set<unknown>();

  root
    .find(j.CallExpression, { callee: { name: 'styled' } })
    .filter(path => exportedName(path, path.node.arguments[0]) === 'ImpressionArea')
    .forEach(path => {
      let outer: ASTPath = path.parent;

      while (['TaggedTemplateExpression', 'CallExpression'].includes(outer.node.type)) {
        outer = outer.parent;
      }

      if (!j.VariableDeclarator.check(outer.node) || !j.Identifier.check(outer.node.id)) {
        return;
      }

      const { id } = outer.node;
      const isPassedAround = root
        .find(j.Identifier, { name: id.name })
        .some(
          reference =>
            reference.node !== id &&
            !reference.node.type.startsWith('JSX') &&
            declarationOf(reference, id.name)?.node === id
        );

      if (!isPassedAround && !j.ExportNamedDeclaration.check(outer.parent.parent.node)) {
        styledAreas.add(id).add(path.node);
      }
    });

  function holdsThreshold(type: Node | null | undefined, seen = new Set<string>()): boolean {
    if (j.TSTypeLiteral.check(type) || j.TSInterfaceBody.check(type)) {
      const members = j.TSTypeLiteral.check(type) ? type.members : type.body;

      return members.some(member => 'key' in member && keyName(member.key) === 'timeThreshold');
    }

    if (j.TSIntersectionType.check(type)) {
      return type.types.some(part => holdsThreshold(part, seen));
    }

    if (j.TSUnionType.check(type)) {
      return type.types.every(part => j.TSUndefinedKeyword.check(part) || holdsThreshold(part, new Set(seen)));
    }

    if (j.TSParenthesizedType.check(type)) {
      return holdsThreshold(type.typeAnnotation, seen);
    }

    if (j.TSTypeQuery.check(type)) {
      return /\bImpressionArea$/.test(text(type));
    }

    if (!j.TSTypeReference.check(type) && !j.TSExpressionWithTypeArguments.check(type)) {
      return false;
    }

    const name = text(j.TSTypeReference.check(type) ? type.typeName : type.expression);
    const [first, keys] = type.typeParameters?.params ?? [];

    if (keys !== undefined && (name === 'Omit' || name === 'Pick')) {
      return (
        /^[\s|]*['"][^<>()]*$/.test(text(keys)) &&
        (name === 'Pick') === /['"]timeThreshold['"]/.test(text(keys)) &&
        holdsThreshold(first, seen)
      );
    }

    if (/^(React\.)?(ComponentProps(With(out)?Ref)?|PropsWithChildren|Partial|Readonly|Required)$/.test(name)) {
      return holdsThreshold(first, seen);
    }

    if (seen.has(text(type))) {
      return false;
    }

    seen.add(text(type));

    return [
      ...root
        .find(j.TSTypeAliasDeclaration, { id: { name } })
        .nodes()
        .map(({ typeAnnotation }) => typeAnnotation),
      ...root
        .find(j.TSInterfaceDeclaration, { id: { name } })
        .nodes()
        .flatMap(declaration => [declaration.body, ...(declaration.extends ?? [])]),
    ].some(part => holdsThreshold(part, seen));
  }

  function migrateSpreadThreshold(path: ASTPath, attribute: Node, argument: Node) {
    const binding = j.Identifier.check(argument) ? declarationOf(path, argument.name) : undefined;

    if (binding === undefined) {
      return false;
    }

    const isRest = binding.parent.node.type === 'RestElement';
    const isProps = isRest || j.Function.check(binding.parent.node);
    const annotated: Node[] = isProps
      ? [isRest ? binding.parent.parent.node : binding.node]
      : root.find(j.TSPropertySignature, { key: { name: text(argument) } }).nodes();

    if (
      !annotated.some(
        node =>
          'typeAnnotation' in node &&
          j.TSTypeAnnotation.check(node.typeAnnotation) &&
          holdsThreshold(node.typeAnnotation.typeAnnotation)
      )
    ) {
      return false;
    }

    const { start, end } = spanOf(attribute);

    replace(start, start, `timeThresholdMs={${text(argument)}${isProps ? '' : '?'}.timeThreshold} `);
    replace(end, end, ' {...{ timeThreshold: undefined }}');

    return true;
  }

  root.find(j.JSXOpeningElement).forEach(path => {
    const { name, attributes = [] } = path.node;
    const isStyledArea = j.JSXIdentifier.check(name) && styledAreas.has(declarationOf(path, name.name)?.node);

    if (exportedName(path, name) !== 'ImpressionArea' && !isStyledArea) {
      return;
    }

    const thresholdAt = attributes.findLastIndex(
      attribute => attribute.type === 'JSXAttribute' && attribute.name.name === 'timeThreshold'
    );

    const isMigrated = attributes.some(
      attribute => attribute.type === 'JSXAttribute' && attribute.name.name === 'timeThresholdMs'
    );

    const spreads = attributes.filter(
      attribute =>
        attribute.type === 'JSXSpreadAttribute' &&
        !/^stylex\.props\(/.test(text(attribute.argument)) &&
        !restExcludes(path, attribute.argument, ['timeThreshold'])
    );

    attributes.forEach((attribute, index) => {
      if (attribute.type === 'JSXSpreadAttribute') {
        const { argument } = attribute;

        if (
          thresholdAt > index ||
          isMigrated ||
          !spreads.includes(attribute) ||
          (thresholdAt === -1 && spreads.length === 1 && migrateSpreadThreshold(path, attribute, argument))
        ) {
          return;
        }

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

  [...root.find(j.Identifier).paths(), ...root.find(j.MemberExpression).paths()].forEach(path => {
    const { node } = path;
    const parent: Node = path.parent.node;
    const hook = exportedName(path, node);

    if (hook === 'ImpressionArea' && j.CallExpression.check(parent) && parent.arguments[0] === node) {
      const [, props] = parent.arguments;

      if (/^(React\.)?createElement$/.test(text(parent.callee))) {
        if (props !== undefined && !j.NullLiteral.check(props)) {
          renameOptions(path, hook, IMPRESSION_AREA_CHANGE, props);
        }
        return;
      }

      if (styledAreas.has(parent)) {
        return;
      }
    }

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
