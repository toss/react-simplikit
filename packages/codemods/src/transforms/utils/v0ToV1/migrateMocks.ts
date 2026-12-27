import j from 'jscodeshift';

import { ROOT_PACKAGE_NAME } from '../constants.ts';
import { spanOf, type Splice } from '../source.ts';

import { importOf, NAMESPACE } from './bindings.ts';
import { ARGUMENT_CHANGES, CHANGED_EXPORTS, IMPRESSION_AREA_CHANGE, OPTION_CHANGES, TUPLE_ACTIONS } from './changes.ts';
import type { Context } from './createContext.ts';
import { enclosingFunction, type Node, unwrap } from './nodes.ts';

export const MOCK_CALLS = new Set(
  ['mock', 'doMock', 'setMock', 'createMockFromModule', 'genMockFromModule', 'requireMock', 'importMock'].flatMap(
    method => [`vi.${method}`, `jest.${method}`]
  )
);

const SPY_CALLS = new Set(['vi.spyOn', 'jest.spyOn']);

function returnedValues(fn: Node): Node[] {
  if (j.ArrowFunctionExpression.check(fn) && !j.BlockStatement.check(fn.body)) {
    return [unwrap(fn.body)];
  }

  return j(fn)
    .find(j.ReturnStatement)
    .filter(path => enclosingFunction(path).node === fn)
    .nodes()
    .map(({ argument }) => unwrap(argument ?? j.identifier('undefined')));
}

function tupleEdits({ text, containsComment }: Context, keys: string[], tuple: Node): Splice[] | undefined {
  if (!j.ArrayExpression.check(tuple) || containsComment(tuple)) {
    return undefined;
  }

  const [value, ...actions] = tuple.elements;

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

function tupleMockEdits(context: Context, keys: string[], mock: Node): Splice[] | undefined {
  if (!j.Function.check(mock) || mock.returnType != null) {
    return undefined;
  }

  const edits = returnedValues(mock).map(value => tupleEdits(context, keys, value));

  return edits.length > 0 && edits.every(edit => edit !== undefined) ? edits.flat() : undefined;
}

function preservedCallbackMockEdits({ code, text }: Context, mock: Node, param: Node): Splice[] | undefined {
  if (j.ObjectPattern.check(param)) {
    return [];
  }

  if (!j.Identifier.check(param)) {
    return undefined;
  }

  const { start, end } = spanOf(param);
  const pattern = param.name === 'callback' ? '{ callback }' : `{ callback: ${param.name} }`;
  const typed =
    param.typeAnnotation == null
      ? pattern
      : `${pattern}: { callback: ${text(param.typeAnnotation).replace(/^:\s*/, '')} }`;
  const hasParentheses = code.slice(spanOf(mock).start, start).includes('(');

  return [{ start, end, text: hasParentheses ? typed : `(${typed})` }];
}

function returnsCallback({ text }: Context, mock: Node) {
  return (
    j.Function.check(mock) &&
    returnedValues(mock).every(value => j.Function.check(value) || /^(vi|jest)\.fn\(/.test(text(value)))
  );
}

function mockEdits(context: Context, name: string, mock: Node): Splice[] | undefined {
  const { text, keyName, hasKey } = context;

  if (name === 'useCounter') {
    return undefined;
  }

  if (Object.hasOwn(TUPLE_ACTIONS, name)) {
    return tupleMockEdits(context, TUPLE_ACTIONS[name], mock);
  }

  if (name === 'useIntersectionObserver' && context.isUpgradingFromBefore('0.3.0') && !returnsCallback(context, mock)) {
    return undefined;
  }

  if (/^(vi|jest)\.fn\(\)$/.test(text(mock))) {
    return [];
  }

  if (!j.Function.check(mock) || mock.params.some(({ type }) => type === 'RestElement')) {
    return undefined;
  }

  const change = name === 'ImpressionArea' ? IMPRESSION_AREA_CHANGE : OPTION_CHANGES[name];
  const param = mock.params[(change ?? ARGUMENT_CHANGES[name])?.index ?? 0];

  if (param === undefined) {
    return [];
  }

  if (name === 'usePreservedCallback') {
    return preservedCallbackMockEdits(context, mock, param);
  }

  const readsOnlyKeptKeys =
    change !== undefined &&
    j.ObjectPattern.check(param) &&
    param.properties.every(
      property =>
        'key' in property &&
        property.computed !== true &&
        !hasKey(property, 'edges') &&
        !Object.hasOwn(change.renames, keyName(property.key))
    );

  return readsOnlyKeptKeys ? [] : undefined;
}

function factoryEdits(context: Context, callee: string, factory: Node | undefined): Splice[] | undefined {
  const { text, keyName } = context;

  if (!/\.(mock|doMock)$/.test(callee) || !j.Function.check(factory)) {
    return undefined;
  }

  const [exported, ...others] = returnedValues(factory);

  if (!j.ObjectExpression.check(exported) || others.length > 0) {
    return undefined;
  }

  const edits = exported.properties.map(property => {
    if (property.type === 'SpreadElement') {
      const { argument } = property;
      const declarators = j(factory)
        .find(j.VariableDeclarator, { id: { name: text(argument) } })
        .nodes();
      const spreadsActual = [argument, ...declarators].some(node =>
        /\b(importOriginal|importActual|requireActual)\b/.test(text(node))
      );

      return spreadsActual ? [] : undefined;
    }

    if (!('key' in property) || property.computed === true) {
      return undefined;
    }

    const name = keyName(property.key);

    return CHANGED_EXPORTS.has(name)
      ? mockEdits(context, name, 'value' in property ? unwrap(property.value) : property)
      : [];
  });

  return edits.every(edit => edit !== undefined) ? edits.flat() : undefined;
}

export function migrateMocks(context: Context) {
  const { root, splices, text, report } = context;

  const mocks = root
    .find(j.CallExpression)
    .paths()
    .flatMap(path => {
      const { node } = path;
      const callee = text(node.callee);
      const [target = '', member = ''] = node.arguments.map(argument => text(argument).replace(/\s/g, ''));

      if (MOCK_CALLS.has(callee) && target.replace(/^import\((.*)\)$/, '$1').slice(1, -1) === ROOT_PACKAGE_NAME) {
        return [{ node, edits: factoryEdits(context, callee, node.arguments[1]) }];
      }

      const spiesOnChanged =
        SPY_CALLS.has(callee) &&
        importOf(context, path, target) === NAMESPACE &&
        CHANGED_EXPORTS.has(member.slice(1, -1));

      return spiesOnChanged ? [{ node, edits: undefined }] : [];
    });

  mocks.forEach(({ node, edits }) => {
    if (edits === undefined) {
      report(
        node,
        'This test mocks react-simplikit. Mocked return values and options of APIs that changed in v1 are not migrated; update them by hand.'
      );
      return;
    }

    splices.push(...edits);
  });
}
