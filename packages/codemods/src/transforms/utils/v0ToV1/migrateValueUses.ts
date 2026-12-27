import j from 'jscodeshift';

import { exportedName } from './bindings.ts';
import { CHANGED_EXPORTS, IMPRESSION_AREA_CHANGE } from './changes.ts';
import type { Context } from './createContext.ts';
import { renameOptions } from './migrateOptions.ts';
import { type Node, TYPE_WRAPPERS } from './nodes.ts';

function isReference(node: Node, parent: Node) {
  const isName =
    (('key' in parent && parent.key === node) || ('property' in parent && parent.property === node)) &&
    !('computed' in parent && parent.computed === true);
  const isCallee = 'callee' in parent && parent.callee === node;
  const isTypeOrModule = /^(Import|Export|TS)/.test(parent.type) && !TYPE_WRAPPERS.has(parent.type);

  return !node.type.startsWith('JSX') && !isName && !isCallee && !isTypeOrModule;
}

export function migrateValueUses(context: Context, styledCalls: Set<unknown>) {
  const { root, imports, text, report } = context;

  [...root.find(j.Identifier).paths(), ...root.find(j.MemberExpression).paths()].forEach(path => {
    const { node } = path;
    const parent: Node = path.parent.node;
    const exported = exportedName(context, path, node);

    if (exported === undefined || !CHANGED_EXPORTS.has(exported)) {
      return;
    }

    const isPassedArea =
      exported === 'ImpressionArea' && j.CallExpression.check(parent) && parent.arguments[0] === node;

    if (isPassedArea && /^(React\.)?createElement$/.test(text(parent.callee))) {
      const [, props] = parent.arguments;

      if (props !== undefined && !j.NullLiteral.check(props)) {
        renameOptions(context, path, exported, IMPRESSION_AREA_CHANGE, props);
      }
      return;
    }

    if (isPassedArea && styledCalls.has(parent)) {
      return;
    }

    if (!imports.has(node) && isReference(node, parent)) {
      report(
        node,
        `${exported} is used as a value here. Code that calls or renders it through this value is not migrated; update it by hand.`
      );
    }
  });
}
