import j, { type ASTPath, type CallExpression } from 'jscodeshift';

import { spanOf, type Splice } from '../source.ts';

import { declarationOf } from './bindings.ts';
import { TUPLE_ACTIONS } from './changes.ts';
import type { Context } from './createContext.ts';
import { enclosingFunction, type Node, TYPE_WRAPPERS } from './nodes.ts';

const COUNTER_KEYS = new Set(['count', 'increment', 'decrement', 'reset', 'setCount']);

function untypedIdOf(path: ASTPath): Node | undefined {
  const declarator: Node = path.parent.node;

  if (!j.VariableDeclarator.check(declarator)) {
    return undefined;
  }

  const { id } = declarator;

  return 'typeAnnotation' in id && id.typeAnnotation != null ? undefined : id;
}

function readsActions(context: Context, path: ASTPath, name: string, keys: string[]) {
  const own = declarationOf(context, path, name);
  const isAction = (key: Node) => keys.includes(context.text(key).replace(/['"`]/g, ''));
  const picksAction = (pattern: Node) =>
    j.ObjectPattern.check(pattern) && pattern.properties.some(property => 'key' in property && isAction(property.key));

  return j(path.scope.path)
    .find(j.Identifier, { name })
    .some(reference => {
      if (declarationOf(context, reference, name) !== own) {
        return false;
      }

      let read: ASTPath = reference;

      while (TYPE_WRAPPERS.has(read.parent.node.type)) {
        read = read.parent;
      }

      const reader: Node = read.parent.node;

      return (
        (j.MemberExpression.check(reader) && reader.object === read.node && isAction(reader.property)) ||
        (j.VariableDeclarator.check(reader) && reader.init === read.node && picksAction(reader.id)) ||
        (j.AssignmentExpression.check(reader) && reader.right === read.node && picksAction(reader.left))
      );
    });
}

function returnedTupleEdits(context: Context, path: ASTPath, hook: string): Splice[] | undefined {
  const { code, eol } = context;
  const statement: Node = path.parent.node;
  const isArrowBody = j.ArrowFunctionExpression.check(statement);
  const isReturned = j.ReturnStatement.check(statement) && j.BlockStatement.check(path.parent.parent.node);

  if (!isArrowBody && !isReturned) {
    return undefined;
  }

  const owner = enclosingFunction(path);
  const keys = TUPLE_ACTIONS[hook];
  const names = ['value', ...keys];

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
    return undefined;
  }

  const line = code.slice(code.lastIndexOf('\n', outer.start) + 1);
  const indent = line.slice(0, line.length - line.trimStart().length) + (isArrowBody ? '  ' : '');

  const declaration = `const [value, { ${keys.join(', ')} }] = `;
  const result = `;${eol}${indent}return [${names.join(', ')}]${context.isTypeScript ? ' as const' : ''};`;

  if (isArrowBody) {
    return [
      { start: call.start, end: call.start, text: `{${eol}${indent}${declaration}` },
      { start: call.end, end: call.end, text: `${result}${eol}${indent.slice(2)}}` },
    ];
  }

  return [
    { start: outer.start, end: call.start, text: declaration },
    { start: call.end, end: outer.end, text: result },
  ];
}

export function valueActionsTuple({ text }: Context, [value, ...actions]: (Node | null)[], keys: string[]) {
  const properties = actions.flatMap((action, index) => {
    if (action === null) {
      return [];
    }

    return text(action) === keys[index] ? [keys[index]] : [`${keys[index]}: ${text(action)}`];
  });

  return `[${value === null ? '' : text(value)}, { ${properties.join(', ')} }]`;
}

export function migrateTuple(context: Context, path: ASTPath<CallExpression>, hook: string) {
  const { report } = context;
  const returnedEdits = returnedTupleEdits(context, path, hook);

  if (returnedEdits !== undefined) {
    context.splices.push(...returnedEdits);
    return;
  }

  const id = untypedIdOf(path);
  const keys = TUPLE_ACTIONS[hook];

  if (!j.ArrayPattern.check(id)) {
    report(id ?? path.node, `${hook} now returns [value, actions]. Update the code reading its return value by hand.`);
    return;
  }

  const [, ...actions] = id.elements;
  const [first] = actions;

  if (
    first === undefined ||
    (actions.length === 1 &&
      (j.ObjectPattern.check(first) || (j.Identifier.check(first) && readsActions(context, path, first.name, keys))))
  ) {
    return;
  }

  const unreadable = actions.find(
    (element, index) => element !== null && (!j.Identifier.check(element) || keys[index] === undefined)
  );

  if (unreadable != null) {
    report(unreadable, `${hook} now returns [value, actions]. Rewrite this destructuring by hand.`);
    return;
  }

  if (context.containsComment(id)) {
    report(id, `${hook} now returns [value, actions]. This destructuring holds a comment, so rewrite it by hand.`);
    return;
  }

  context.replaceNode(id, valueActionsTuple(context, id.elements, keys));
}

export function migrateCounter(context: Context, path: ASTPath<CallExpression>) {
  const { report } = context;
  const id = untypedIdOf(path);

  if (id === undefined) {
    report(path.node, 'useCounter now returns [value, actions]. Update the code reading its return value by hand.');
    return;
  }

  if (j.ArrayPattern.check(id)) {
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
      actions.push(context.text(property));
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

  if (context.containsComment(id)) {
    report(id, 'useCounter now returns [count, actions]. This destructuring holds a comment, so rewrite it by hand.');
    return;
  }

  context.replaceNode(id, actions.length === 0 ? `[${count}]` : `[${count}, { ${actions.join(', ')} }]`);
}
