import j, { type ASTPath, type JSXSpreadAttribute } from 'jscodeshift';

import { spanOf, type Splice } from '../source.ts';

import { declarationOf, exportedName, restExcludes, typeDeclarationsOf } from './bindings.ts';
import type { Context } from './createContext.ts';
import type { Node } from './nodes.ts';

export function collectStyledAreas(context: Context) {
  const { root } = context;
  const ids = new Set<unknown>();
  const calls = new Set<unknown>();

  root
    .find(j.CallExpression, { callee: { name: 'styled' } })
    .filter(path => exportedName(context, path, path.node.arguments[0]) === 'ImpressionArea')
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
            declarationOf(context, reference, id.name)?.node === id
        );

      if (!isPassedAround && !j.ExportNamedDeclaration.check(outer.parent.parent.node)) {
        ids.add(id);
        calls.add(path.node);
      }
    });

  return { ids, calls };
}

function holdsThreshold(context: Context, type: Node | null | undefined, seen = new Set<string>()): boolean {
  const { text, hasKey } = context;

  if (j.TSTypeLiteral.check(type) || j.TSInterfaceBody.check(type)) {
    const members = j.TSTypeLiteral.check(type) ? type.members : type.body;

    return members.some(member => hasKey(member, 'timeThreshold'));
  }

  if (j.TSIntersectionType.check(type)) {
    return type.types.some(part => holdsThreshold(context, part, seen));
  }

  if (j.TSUnionType.check(type)) {
    return type.types.every(part => j.TSUndefinedKeyword.check(part) || holdsThreshold(context, part, new Set(seen)));
  }

  if (j.TSParenthesizedType.check(type)) {
    return holdsThreshold(context, type.typeAnnotation, seen);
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
      holdsThreshold(context, first, seen)
    );
  }

  if (/^(React\.)?(ComponentProps(With(out)?Ref)?|PropsWithChildren|Partial|Readonly|Required)$/.test(name)) {
    return holdsThreshold(context, first, seen);
  }

  if (seen.has(text(type))) {
    return false;
  }

  seen.add(text(type));

  return typeDeclarationsOf(context, name)
    .flatMap<Node>(declaration =>
      j.TSInterfaceDeclaration.check(declaration)
        ? [declaration.body, ...(declaration.extends ?? [])]
        : [declaration.typeAnnotation]
    )
    .some(part => holdsThreshold(context, part, seen));
}

function spreadThresholdEdits(context: Context, path: ASTPath, spread: JSXSpreadAttribute): Splice[] | undefined {
  const { root, text } = context;
  const { argument } = spread;
  const binding = j.Identifier.check(argument) ? declarationOf(context, path, argument.name) : undefined;

  if (binding === undefined) {
    return undefined;
  }

  const isRest = binding.parent.node.type === 'RestElement';
  const isProps = isRest || j.Function.check(binding.parent.node);
  const declared: Node = isRest ? binding.parent.parent.node : binding.node;
  const annotated = isProps ? [declared] : root.find(j.TSPropertySignature, { key: { name: text(argument) } }).nodes();

  const isThresholdTyped = annotated.some(
    node =>
      'typeAnnotation' in node &&
      j.TSTypeAnnotation.check(node.typeAnnotation) &&
      holdsThreshold(context, node.typeAnnotation.typeAnnotation)
  );

  if (!isThresholdTyped) {
    return undefined;
  }

  const { start, end } = spanOf(spread);

  return [
    { start, end: start, text: `timeThresholdMs={${text(argument)}${isProps ? '' : '?'}.timeThreshold} ` },
    { start: end, end, text: ' {...{ timeThreshold: undefined }}' },
  ];
}

export function migrateImpressionAreas(context: Context, styledIds: Set<unknown>) {
  const { root, splices, text, replaceNode, report } = context;

  root.find(j.JSXOpeningElement).forEach(path => {
    const { name, attributes = [] } = path.node;
    const isStyledArea = j.JSXIdentifier.check(name) && styledIds.has(declarationOf(context, path, name.name)?.node);

    if (exportedName(context, path, name) !== 'ImpressionArea' && !isStyledArea) {
      return;
    }

    const named = attributes.filter(attribute => attribute.type === 'JSXAttribute');
    const thresholds = named.filter(attribute => attribute.name.name === 'timeThreshold');

    thresholds.forEach(attribute => replaceNode(attribute.name, 'timeThresholdMs'));

    if (named.some(attribute => attribute.name.name === 'timeThresholdMs')) {
      return;
    }

    const spreads = attributes
      .filter(attribute => attribute.type === 'JSXSpreadAttribute')
      .filter(
        ({ argument }) =>
          !/^stylex\.props\(/.test(text(argument)) && !restExcludes(context, path, argument, ['timeThreshold'])
      );

    const edits =
      thresholds.length === 0 && spreads.length === 1 ? spreadThresholdEdits(context, path, spreads[0]) : undefined;

    if (edits !== undefined) {
      splices.push(...edits);
      return;
    }

    const lastThreshold = thresholds.at(-1);

    spreads
      .filter(spread => lastThreshold === undefined || spanOf(spread).start > spanOf(lastThreshold).start)
      .forEach(spread => {
        report(spread, 'ImpressionArea: a `timeThreshold` inside these spread props is not renamed. Check it by hand.');
      });
  });
}
