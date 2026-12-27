import j, { type ASTNode, type ASTPath } from 'jscodeshift';

export type Node = ASTNode & { type: string };

export const TYPE_WRAPPERS = new Set([
  'TSAsExpression',
  'TSSatisfiesExpression',
  'TSTypeAssertion',
  'TSNonNullExpression',
]);

export function unwrap(node: Node): Node {
  return TYPE_WRAPPERS.has(node.type) ? unwrap((node as Node & { expression: Node }).expression) : node;
}

export function isPlainReference(node: Node): boolean {
  if (j.MemberExpression.check(node) || j.OptionalMemberExpression.check(node)) {
    return node.computed !== true && isPlainReference(node.object);
  }

  return j.Identifier.check(node);
}

export function enclosingFunction(path: ASTPath) {
  let owner: ASTPath = path.parent;

  while (!j.Function.check(owner.node)) {
    owner = owner.parent;
  }

  return owner;
}

export function isInside(path: ASTPath, block: ASTPath) {
  for (let current: ASTPath | null = path; current != null; current = current.parent) {
    if (current.node === block.node) {
      return true;
    }
  }

  return false;
}
