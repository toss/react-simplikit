import j, { type ASTPath, type CallExpression } from 'jscodeshift';

import { spanOf } from '../source.ts';

import { declarationOf, exportedName, holdsObject, initOf, isDeclarationId } from './bindings.ts';
import type { Context } from './createContext.ts';
import { isInside, type Node, unwrap } from './nodes.ts';

function isStateSetter({ text }: Context, { node, parent }: ASTPath) {
  const declarator: Node | undefined = parent.parent?.node;

  return (
    j.ArrayPattern.check(parent.node) &&
    parent.node.elements[1] === node &&
    j.VariableDeclarator.check(declarator) &&
    j.CallExpression.check(declarator.init) &&
    /^(React\.)?useState$/.test(text(declarator.init.callee))
  );
}

function isStable(context: Context, path: ASTPath, node: Node): boolean {
  const binding = j.Identifier.check(node) ? declarationOf(context, path, node.name) : undefined;

  if (binding === undefined) {
    return false;
  }

  const declaration = isDeclarationId(binding) ? binding.parent : binding;
  const isModuleLevel = j(declaration).closest(j.Function).length === 0;

  if (isModuleLevel || isStateSetter(context, binding)) {
    return true;
  }

  const init = initOf(context, path, node);
  const call = init !== undefined && unwrap(init.node);

  if (init === undefined || !j.CallExpression.check(call)) {
    return false;
  }

  const callee = context.text(call.callee);
  const deps = call.arguments[1];

  return (
    exportedName(context, path, call.callee) === 'usePreservedCallback' ||
    /^(React\.)?useRef$/.test(callee) ||
    (/^(React\.)?use(Callback|Memo)$/.test(callee) &&
      j.ArrayExpression.check(deps) &&
      deps.elements.every(dep => dep !== null && isStable(context, init, dep)))
  );
}

function isUsedOnlyInside(context: Context, callback: ASTPath, binding: ASTPath, name: string) {
  return context.root
    .find(j.Identifier, { name })
    .every(
      reference =>
        reference.node === binding.node ||
        isInside(reference, callback) ||
        declarationOf(context, reference, name)?.node !== binding.node
    );
}

function onlySetsOwnState(context: Context, callback: ASTPath) {
  if (!j.Function.check(callback.node) || j(callback).find(j.Function).length > 0) {
    return false;
  }

  return j(callback)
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

      const binding = declarationOf(context, reference, node.name);

      if (binding === undefined) {
        return false;
      }

      return (
        isInside(binding, callback) ||
        (isStateSetter(context, binding) && isUsedOnlyInside(context, callback, binding, node.name))
      );
    });
}

export function keepObservingEachRender(context: Context, path: ASTPath<CallExpression>, options: Node) {
  const { text, insertAt, report } = context;
  const isBound = j.MemberExpression.check(path.parent.node) && text(path.parent.node.property) === 'bind';

  if (isBound || isStable(context, path, options) || onlySetsOwnState(context, path.get('arguments', 0))) {
    return;
  }

  if (!holdsObject(context, path, options)) {
    report(
      options,
      'useIntersectionObserver: v1 compares the options by value, so a new options object no longer observes the element again. Check that the callback does not rely on it.'
    );
    return;
  }

  insertAt(spanOf(path.node).end, '.bind(null /* observe again on every render, as in v0 */)');
}

function importEffect({ root, eol, text, hasKey, insertAt }: Context) {
  const declarations = root.find(j.ImportDeclaration).nodes();
  const reactSpecifiers = declarations
    .filter(({ source, importKind }) => source.value === 'react' && importKind !== 'type')
    .flatMap(({ specifiers = [] }) => specifiers);

  const importedEffect = reactSpecifiers.find(
    specifier => specifier.type === 'ImportSpecifier' && specifier.imported.name === 'useEffect'
  );

  if (importedEffect !== undefined) {
    return String(importedEffect.local?.name);
  }

  const lastNamed = reactSpecifiers.findLast(specifier => specifier.type === 'ImportSpecifier');

  if (lastNamed !== undefined) {
    insertAt(spanOf(lastNamed).end, ', useEffect');
    return 'useEffect';
  }

  const [wholeReact] = reactSpecifiers;

  if (wholeReact !== undefined) {
    return `${wholeReact.local?.name}.useEffect`;
  }

  const [required] = root
    .find(j.VariableDeclarator, { init: { callee: { name: 'require' }, arguments: [{ value: 'react' }] } })
    .filter(path => j.Program.check(path.parent.parent.node))
    .nodes();

  if (required === undefined) {
    const [firstStatement] = root.find(j.Program).get().node.body;
    const statement =
      declarations.length === 0 ? `const { useEffect } = require('react');` : `import { useEffect } from 'react';`;

    insertAt(spanOf(firstStatement).start, `${statement}${eol}`);
    return 'useEffect';
  }

  if (!j.ObjectPattern.check(required.id)) {
    return `${text(required.id)}.useEffect`;
  }

  const requiredEffect = required.id.properties.find(property => hasKey(property, 'useEffect'));

  if (requiredEffect !== undefined && 'value' in requiredEffect) {
    return text(requiredEffect.value);
  }

  insertAt(spanOf(required.id).start + 1, ' useEffect,');
  return 'useEffect';
}

export function keepImmediateOnCallbackChange(
  context: Context,
  path: ASTPath<CallExpression>,
  [callback, options]: Node[]
) {
  const { code, eol, comments, usedNames, isTypeScript, text, replace } = context;
  const properties = j.ObjectExpression.check(options) ? options.properties : [];
  const [property] = properties;
  const isImmediateOnly = properties.length === 1 && context.hasKey(property, 'immediate') && 'value' in property;
  const immediateText = isImmediateOnly ? text(property.value) : undefined;

  if (options === undefined || text(options).replace(/\s/g, '') === '{}' || immediateText === 'false') {
    return;
  }

  if (isStable(context, path, callback) || onlySetsOwnState(context, path.get('arguments', 0))) {
    return;
  }

  const statement: ASTPath = path.parent;
  const outer = spanOf(statement.node);
  const { start, end } = spanOf(callback);

  const isOwnStatement = j.ExpressionStatement.check(statement.node) && j.BlockStatement.check(statement.parent.node);
  const losesComment = comments.some(
    comment =>
      comment.start >= outer.start && comment.end <= outer.end && !(comment.start >= start && comment.end <= end)
  );

  if (immediateText !== 'true' || !isOwnStatement || losesComment) {
    context.report(
      path.node,
      'useVisibilityEvent: with `immediate`, v1 calls back once on mount and not again when the callback changes. If the callback must run again, call it from a `useEffect` that depends on it.'
    );
    return;
  }

  context.effectName ||= importEffect(context);

  const indent = code.slice(code.lastIndexOf('\n', outer.start) + 1, outer.start).replace(/\S.*/, '');
  const keepsCallback = j.Identifier.check(callback) && !isTypeScript;
  let name = keepsCallback ? callback.name : 'handleVisibilityChange';

  for (let count = 2; !keepsCallback && usedNames.has(name); count++) {
    name = `handleVisibilityChange${count}`;
  }

  usedNames.add(name);

  const calls = [
    `${text(path.node.callee)}(${name});`,
    `${context.effectName}(() => {`,
    `  ${name}(document.visibilityState);`,
    `}, [${name}]);`,
  ].join(`${eol}${indent}`);

  if (keepsCallback) {
    replace(outer.start, outer.end, calls);
    return;
  }

  const type = isTypeScript ? ': (state: DocumentVisibilityState) => void' : '';

  replace(outer.start, start, `const ${name}${type} = `);
  replace(end, outer.end, `;${eol}${indent}${calls}`);
}
