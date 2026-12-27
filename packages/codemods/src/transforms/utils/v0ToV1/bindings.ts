import j, { type ASTPath, type Collection } from 'jscodeshift';

import type { Context } from './createContext.ts';
import { isInside, type Node, unwrap } from './nodes.ts';

export const NAMESPACE = '*';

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

export function collectUnscopedBindings(root: Collection): ASTPath[] {
  const names = [
    ...root.find(j.ClassExpression).paths(),
    ...root.find(j.StaticBlock).find(j.FunctionDeclaration).paths(),
  ].map(path => path.get('id'));

  const parameterProperties = root
    .find(j.TSParameterProperty)
    .paths()
    .map(path => path.get('parameter'))
    .map(parameter => (j.AssignmentPattern.check(parameter.node) ? parameter.get('left') : parameter));

  const blockVariables = [...root.find(j.StaticBlock).paths(), ...root.find(j.CatchClause).paths()].flatMap(block =>
    j(block)
      .find(j.VariableDeclarator)
      .paths()
      .map(declarator => declarator.get('id'))
      .flatMap(id => (j.Identifier.check(id.node) ? [id] : j(id).find(j.Identifier).paths()))
      .filter(({ node, parent }) => !('key' in parent.node && parent.node.key === node))
  );

  return [...names, ...parameterProperties, ...blockVariables];
}

export function isDeclarationId({ node, parent }: ASTPath) {
  return 'id' in parent.node && parent.node.id === node;
}

function blockOf(binding: ASTPath): ASTPath {
  const { parent } = binding;
  const isId = isDeclarationId(binding);

  if (isId && (j.FunctionExpression.check(parent.node) || j.ClassExpression.check(parent.node))) {
    return parent;
  }

  let block: ASTPath = isId ? parent.parent : parent;
  let isVar = false;

  while (!(isVar ? VAR_BLOCKS : BLOCKS).has(block.node.type) && !j.Function.check(block.node)) {
    isVar ||= j.VariableDeclaration.check(block.node) && block.node.kind === 'var';
    block = block.parent;
  }

  return block;
}

export function declarationOf({ unscoped }: Context, path: ASTPath, name: string) {
  const declared = unscoped.filter(({ node }) => j.Identifier.check(node) && node.name === name);

  for (let scope = path.scope.lookup(name); scope != null; scope = scope.parent?.lookup(name)) {
    declared.push(...(scope.getBindings()[name] as ASTPath[]));
  }

  const visible = declared
    .map(binding => ({ binding, block: blockOf(binding) }))
    .filter(({ block }) => isInside(path, block));

  return visible.find(({ block }) => visible.every(other => isInside(block, other.block)))?.binding;
}

export function initOf(context: Context, path: ASTPath, node: Node): ASTPath<Node> | undefined {
  if (!j.Identifier.check(node)) {
    return undefined;
  }

  const declarator = declarationOf(context, path, node.name)?.parent;

  return j.VariableDeclarator.check(declarator?.node) && declarator.node.init != null
    ? declarator.get('init')
    : undefined;
}

export function importOf(context: Context, path: ASTPath, name: string) {
  return context.locals.has(name) ? context.imports.get(declarationOf(context, path, name)?.node) : undefined;
}

export function exportedName(context: Context, path: ASTPath, node: Node) {
  const [first, second, ...rest] = context.text(node).replace(/\s/g, '').split('.');
  const imported = importOf(context, path, first);

  if (second === undefined) {
    return imported;
  }

  return imported === NAMESPACE && rest.length === 0 ? second : undefined;
}

export function holdsObject(context: Context, path: ASTPath, node: Node) {
  const value = initOf(context, path, unwrap(node))?.node ?? node;

  return j.ObjectExpression.check(unwrap(value));
}

export function restExcludes(context: Context, path: ASTPath, node: Node, keys: string[]) {
  const rest = j.Identifier.check(node) ? declarationOf(context, path, node.name)?.parent : undefined;
  const pattern: Node | undefined = rest?.node.type === 'RestElement' ? rest.parent.node : undefined;

  return (
    j.ObjectPattern.check(pattern) &&
    keys.every(key => pattern.properties.some(property => context.hasKey(property, key)))
  );
}

export function typeDeclarationsOf({ root }: Context, name: string) {
  return [
    ...root.find(j.TSTypeAliasDeclaration, { id: { name } }).nodes(),
    ...root.find(j.TSInterfaceDeclaration, { id: { name } }).nodes(),
  ];
}
