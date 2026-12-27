import j, { type ASTPath, type CallExpression } from 'jscodeshift';

import { exportedName } from './bindings.ts';
import { ARGUMENT_CHANGES, CHANGED_EXPORTS, OPTION_CHANGES } from './changes.ts';
import type { Context } from './createContext.ts';
import { keepImmediateOnCallbackChange, keepObservingEachRender } from './keepExtraRuns.ts';
import { keepJsonCodec } from './keepJsonCodec.ts';
import { moveIntoOptions, renameOptions } from './migrateOptions.ts';
import { migrateCounter, migrateTuple } from './migrateStateHooks.ts';
import { migrateInterval, migrateTimeout } from './migrateTimers.ts';
import { type Node, unwrap } from './nodes.ts';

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

function widenEventParameters({ root, text, replaceNode }: Context, path: ASTPath, callback: Node | undefined) {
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

      replaceNode(type, `Pick<Event, ${keys.join(' | ')}>`);
    }
  });
}

function migrateValueType(context: Context, path: ASTPath<CallExpression>, hook: string, options: Node) {
  const { text, hasKey } = context;
  const typeParameters = path.node.typeParameters ?? path.node.typeArguments;
  const valueType = typeParameters?.params[0];

  if (typeParameters == null || valueType === undefined || j.TSFunctionType.check(valueType)) {
    return;
  }

  if (!j.ObjectExpression.check(options)) {
    context.report(
      typeParameters,
      `${hook}: the type argument now types the callback. If it types the value, change it to \`(value: ${text(valueType)}) => void\` by hand.`
    );
    return;
  }

  if (options.properties.some(property => hasKey(property, 'onChange'))) {
    context.replaceNode(typeParameters, `<(value: ${text(valueType)}) => void>`);
  }
}

function reportMissingImmediate(context: Context, path: ASTPath<CallExpression>, options: Node | undefined) {
  const object = options !== undefined && unwrap(options);
  const setsImmediate =
    j.ObjectExpression.check(object) && object.properties.some(property => context.hasKey(property, 'immediate'));

  if (!setsImmediate) {
    context.report(
      path.node,
      'subscribeKeyboardHeight now calls back right after subscribing. Pass `immediate: false` to keep the v0 behavior.'
    );
  }
}

function migrateArguments(context: Context, path: ASTPath<CallExpression>, hook: string, args: Node[]) {
  if (args.some(({ type }) => type === 'SpreadElement')) {
    context.report(path.node, `${hook}: spread arguments are not migrated. Update this call by hand.`);
    return;
  }

  if (args.some(({ type }) => type === 'SequenceExpression')) {
    context.report(path.node, `${hook}: comma expression arguments are not migrated. Update this call by hand.`);
    return;
  }

  if (hook === 'useInterval') {
    migrateInterval(context, path, args);
    return;
  }

  if (hook === 'useTimeout') {
    migrateTimeout(context, path, args);
    return;
  }

  if (Object.hasOwn(ARGUMENT_CHANGES, hook)) {
    moveIntoOptions(context, path, hook, ARGUMENT_CHANGES[hook], args);

    if (hook === 'useIntersectionObserver' && args[1] !== undefined && context.isUpgradingFromBefore('0.3.0')) {
      keepObservingEachRender(context, path, args[1]);
    }
    return;
  }

  const change = OPTION_CHANGES[hook];

  if (change === undefined || args[change.index] === undefined) {
    return;
  }

  renameOptions(context, path, hook, change, args[change.index]);

  if (change.valueType === true) {
    migrateValueType(context, path, hook, unwrap(args[change.index]));
  }
}

export function migrateCalls(context: Context) {
  context.root.find(j.CallExpression).forEach(path => {
    const hook = exportedName(context, path, path.node.callee);
    const args = path.node.arguments as Node[];

    if (hook === 'useThrottle' || hook === 'useDebounce') {
      widenEventParameters(context, path, args[0]);
    }

    if (hook === 'useVisibilityEvent' && context.isUpgradingFromBefore('0.4.1')) {
      keepImmediateOnCallbackChange(context, path, args);
    }

    if (hook === undefined || !CHANGED_EXPORTS.has(hook)) {
      return;
    }

    switch (hook) {
      case 'useBooleanState':
        migrateTuple(context, path, hook);
        break;
      case 'useStorageState':
        migrateTuple(context, path, hook);
        keepJsonCodec(context, path, args);
        break;
      case 'useCounter':
        migrateCounter(context, path);
        break;
      case 'subscribeKeyboardHeight':
        reportMissingImmediate(context, path, args[0]);
        break;
      default:
        migrateArguments(context, path, hook, args);
    }
  });
}
