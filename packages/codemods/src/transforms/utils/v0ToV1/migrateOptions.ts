import j, { type ASTPath, type CallExpression, type ObjectExpression } from 'jscodeshift';

import { spanOf } from '../source.ts';

import { holdsObject, initOf, restExcludes } from './bindings.ts';
import type { ArgumentChange, OptionChange } from './changes.ts';
import type { Context } from './createContext.ts';
import { isPlainReference, type Node, unwrap } from './nodes.ts';

function replaceEdges(context: Context, path: ASTPath, hook: string, property: ObjectExpression['properties'][number]) {
  const { text, replaceNode } = context;
  const passed = 'value' in property ? property.value : property;
  const declared = initOf(context, path, passed)?.node ?? passed;
  const array = unwrap(/\bas const\b/.test(text(declared)) ? declared : passed);
  const isVariable = isPlainReference(passed) && array === passed;
  const edges = j.ArrayExpression.check(array)
    ? array.elements.map(element => {
        const edge = element && unwrap(element);

        return j.StringLiteral.check(edge) ? edge.value : undefined;
      })
    : [undefined];

  if (
    (!isVariable && !edges.every(edge => edge === 'leading' || edge === 'trailing')) ||
    context.containsComment(property)
  ) {
    context.report(
      property,
      `${hook}: \`edges\` is not a plain array of 'leading' and 'trailing' strings. Replace it with \`leading\` and \`trailing\` by hand.`
    );
    return;
  }

  if (isVariable) {
    const value = text(passed);

    replaceNode(
      property,
      `leading: ${value}?.includes('leading') ?? true, trailing: ${value}?.includes('trailing') ?? true`
    );
    return;
  }

  replaceNode(property, `leading: ${edges.includes('leading')}, trailing: ${edges.includes('trailing')}`);
}

export function renameOptions(
  context: Context,
  path: ASTPath,
  hook: string,
  { renames, edges }: Pick<OptionChange, 'renames' | 'edges'>,
  argument: Node
) {
  const { text, keyName, replaceNode, report } = context;
  const options = unwrap(argument);

  if (!j.ObjectExpression.check(options)) {
    const changes = [
      ...Object.entries(renames).map(([from, to]) => `${from} to ${to}`),
      ...(edges === true ? ['edges to leading and trailing'] : []),
    ];

    report(
      argument,
      `${hook}: the options are not an object literal, so they were not migrated. Change ${changes.join(', ')} by hand.`
    );
    return;
  }

  options.properties.forEach(property => {
    if (!('key' in property)) {
      const changedKeys = [...Object.keys(renames), ...(edges === true ? ['edges'] : [])];

      if (!restExcludes(context, path, property.argument, changedKeys)) {
        report(property, `${hook}: keys inside this spread are not migrated. Check them by hand.`);
      }
      return;
    }

    if (property.computed === true) {
      report(property, `${hook}: computed keys are not migrated. Check this one by hand.`);
      return;
    }

    const { key } = property;
    const name = keyName(key);

    if (name === 'edges' && edges === true) {
      replaceEdges(context, path, hook, property);
      return;
    }

    if (!Object.hasOwn(renames, name)) {
      return;
    }

    if (property.type === 'ObjectProperty' && property.shorthand === true) {
      replaceNode(property, `${renames[name]}: ${name}`);
      return;
    }

    const quote = j.StringLiteral.check(key) ? text(key).charAt(0) : '';

    replaceNode(key, `${quote}${renames[name]}${quote}`);
  });
}

export function hasPlainSeparator({ code }: Context, left: Node, right: Node) {
  return /^\s*,\s*$/.test(code.slice(spanOf(left).end, spanOf(right).start));
}

export function prependToOptions({ code, insertAt, replace }: Context, moved: Node, options: Node, entry: string) {
  const brace = spanOf(options).start;
  const afterBrace = code.slice(brace + 1);
  const space = afterBrace.slice(0, afterBrace.length - afterBrace.trimStart().length);

  insertAt(spanOf(moved).start, `{${space}${entry}`);
  replace(spanOf(moved).end, brace + 1, space === '' ? ', ' : ',');
}

export function moveIntoOptions(
  context: Context,
  path: ASTPath<CallExpression>,
  hook: string,
  { index, key, renames }: ArgumentChange,
  args: Node[]
) {
  const { insertAt, replace, report } = context;
  const moved = args[index];
  const options = args[index + 1];

  if (moved === undefined || holdsObject(context, path, moved)) {
    return;
  }

  const { start, end } = spanOf(moved);
  const entry = j.Identifier.check(moved) && moved.name === key ? '' : `${key}: `;

  if (options === undefined) {
    insertAt(start, `{ ${entry}`);
    insertAt(end, ' }');
    return;
  }

  const renamed = Object.entries(renames ?? {}).map(([from, to]) => ` and change ${from} to ${to}`);
  const fix = `Move ${key} into the options object${renamed.join('')} by hand.`;

  if (!hasPlainSeparator(context, moved, options)) {
    report(moved, `${hook}: a comment or parentheses sit between the arguments. ${fix}`);
    return;
  }

  if (j.ObjectExpression.check(options)) {
    prependToOptions(context, moved, options, entry);

    if (renames !== undefined) {
      renameOptions(context, path, hook, { renames }, options);
    }
    return;
  }

  if (renames !== undefined) {
    report(options, `${hook}: the options are not an object literal, so this call was not migrated. ${fix}`);
    return;
  }

  insertAt(start, `{ ${entry}`);
  replace(end, spanOf(options).start, ', ...');
  insertAt(spanOf(options).end, ' }');
}
