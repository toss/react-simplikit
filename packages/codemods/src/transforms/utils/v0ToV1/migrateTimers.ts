import j, { type ASTPath, type CallExpression, type ObjectExpression } from 'jscodeshift';

import { spanOf } from '../source.ts';

import { declarationOf, holdsObject, initOf } from './bindings.ts';
import type { Context } from './createContext.ts';
import { hasPlainSeparator, prependToOptions, renameOptions } from './migrateOptions.ts';
import { isPlainReference, type Node, unwrap } from './nodes.ts';

function constInitOf(context: Context, path: ASTPath, node: Node) {
  const init = initOf(context, path, node);

  return init?.parent.parent.node.kind === 'const' ? init : undefined;
}

function isNumber(context: Context, path: ASTPath, node: Node, seen = new Set<Node>()): boolean {
  if (['NumericLiteral', 'UnaryExpression', 'BinaryExpression'].includes(node.type)) {
    return true;
  }

  const init = constInitOf(context, path, node);

  if (init === undefined || seen.has(init.node)) {
    return false;
  }

  seen.add(init.node);

  return isNumber(context, init, unwrap(init.node), seen);
}

function isBoolean(context: Context, path: ASTPath, node: Node): boolean {
  if (j.LogicalExpression.check(node)) {
    return isBoolean(context, path, unwrap(node.left)) && isBoolean(context, path, unwrap(node.right));
  }

  const init = constInitOf(context, path, node);

  if (init !== undefined) {
    return !j.Identifier.check(init.node) && isBoolean(context, init, unwrap(init.node));
  }

  return (
    j.BooleanLiteral.check(node) ||
    (j.UnaryExpression.check(node) && node.operator === '!') ||
    (j.BinaryExpression.check(node) && /^([=!]==?|[<>]=?|in|instanceof)$/.test(node.operator))
  );
}

function isDelay(context: Context, path: ASTPath, node: Node) {
  if (isNumber(context, path, node)) {
    return true;
  }

  const binding =
    context.isTypeScript && j.Identifier.check(node) ? declarationOf(context, path, node.name) : undefined;

  if (binding === undefined) {
    return false;
  }

  const parent: Node = binding.parent.node;

  if (parent.type === 'ImportSpecifier' || parent.type === 'ImportDefaultSpecifier') {
    return true;
  }

  if (j.AssignmentPattern.check(parent)) {
    return parent.right.type === 'NumericLiteral';
  }

  if (j.Function.check(parent)) {
    return j.Identifier.check(binding.node) && binding.node.typeAnnotation?.typeAnnotation?.type === 'TSNumberKeyword';
  }

  const pattern: Node | undefined = binding.parent.parent?.node;
  const patternType = j.ObjectPattern.check(pattern) ? pattern.typeAnnotation?.typeAnnotation : undefined;

  return (
    'key' in parent &&
    j.TSTypeLiteral.check(patternType) &&
    patternType.members.some(
      member =>
        j.TSPropertySignature.check(member) &&
        context.hasKey(member, context.keyName(parent.key)) &&
        member.typeAnnotation?.typeAnnotation?.type === 'TSNumberKeyword'
    )
  );
}

function wrapInOptions({ insertAt, replace }: Context, callback: Node, callbackKey: string, delay: Node | undefined) {
  const { start, end } = spanOf(callback);

  insertAt(start, `{ ${callbackKey}: `);

  if (delay === undefined) {
    insertAt(end, ' }');
    return;
  }

  replace(end, spanOf(delay).start, ', delayMs: ');
  insertAt(spanOf(delay).end, ' }');
}

function keepImmediateOnEnable(context: Context, path: ASTPath, options: ObjectExpression) {
  const { text, hasKey, replaceNode, report } = context;
  const immediate = options.properties.find(property => hasKey(property, 'immediate'));
  const enabled = options.properties.find(property => hasKey(property, 'enabled'));

  if (immediate === undefined || !('value' in immediate) || enabled === undefined || !('value' in enabled)) {
    return;
  }

  const immediateText = text(immediate.value);
  const enabledValue = unwrap(enabled.value);

  if (immediateText === 'false' || immediateText === text(enabled.value)) {
    return;
  }

  if (/\buse[A-Z]\w*[(<]/.test(`${immediateText} ${text(enabledValue)}`)) {
    report(
      immediate,
      'useInterval: v1 runs the immediate call only the first time `enabled` turns on. Keep the hook results in variables and pass `enabled` to `immediate` too.'
    );
    return;
  }

  const parenthesize = (node: Node) => (isPlainReference(node) ? text(node) : `(${text(node)})`);
  const isAlwaysBoolean = isBoolean(context, path, enabledValue);
  const enabledText = `${parenthesize(enabledValue)}${isAlwaysBoolean ? '' : ' !== false'}`;

  if (immediateText === 'true') {
    replaceNode(immediate, `immediate: ${isAlwaysBoolean ? text(enabledValue) : enabledText}`);
    return;
  }

  replaceNode(immediate, `immediate: ${enabledText} && ${parenthesize(immediate.value)}`);
}

export function migrateInterval(context: Context, path: ASTPath<CallExpression>, [callback, delay]: Node[]) {
  if (callback === undefined || delay === undefined) {
    return;
  }

  if (!hasPlainSeparator(context, callback, delay)) {
    context.report(
      callback,
      'useInterval: a comment or parentheses sit between the arguments. Rewrite the call as useInterval({ ... }) by hand.'
    );
    return;
  }

  const options = unwrap(delay);

  if (j.ObjectExpression.check(options) && options !== delay) {
    context.report(
      delay,
      'useInterval: the options object sits inside parentheses or a type assertion. Rewrite the call as useInterval({ onTick, delayMs, ... }) by hand.'
    );
    return;
  }

  if (j.ObjectExpression.check(options)) {
    prependToOptions(context, callback, options, 'onTick: ');
    renameOptions(context, path, 'useInterval', { renames: { delay: 'delayMs' } }, delay);

    if (context.isUpgradingFromBefore('0.0.51')) {
      keepImmediateOnEnable(context, path, options);
    }
    return;
  }

  if (!isDelay(context, path, options)) {
    context.report(
      delay,
      'useInterval: the second argument may be a delay or an options object. Rewrite the call as useInterval({ onTick, delayMs, ... }) by hand.'
    );
    return;
  }

  wrapInOptions(context, callback, 'onTick', delay);
}

export function migrateTimeout(context: Context, path: ASTPath<CallExpression>, [callback, delay]: Node[]) {
  if (callback === undefined || (delay === undefined && holdsObject(context, path, callback))) {
    return;
  }

  if (delay !== undefined && !hasPlainSeparator(context, callback, delay)) {
    context.report(
      callback,
      'useTimeout: a comment or parentheses sit between the arguments. Rewrite the call as useTimeout({ ... }) by hand.'
    );
    return;
  }

  wrapInOptions(context, callback, 'onTimeout', delay);
}
