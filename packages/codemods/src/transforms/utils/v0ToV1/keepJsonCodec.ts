import j, { type ASTNode, type ASTPath, type CallExpression } from 'jscodeshift';

import { spanOf } from '../source.ts';

import { typeDeclarationsOf } from './bindings.ts';
import type { Context } from './createContext.ts';
import type { Node } from './nodes.ts';

const JSON_TYPES = new Set([
  'Array',
  'Exclude',
  'Extract',
  'NonNullable',
  'Omit',
  'Partial',
  'Pick',
  'Readonly',
  'ReadonlyArray',
  'Record',
  'Required',
]);

function mayHoldNonJson(context: Context, node: Node, seen = new Set<string>()): boolean {
  const { root, text } = context;
  const types = j(node);
  const references = types.find(j.TSTypeReference);

  const lists = [
    ...types.find(j.TSArrayType).paths(),
    ...types.find(j.TSTupleType).paths(),
    ...references.filter(path => /^(Readonly)?Array$/.test(text(path.node.typeName))).paths(),
  ];

  if (
    [
      j.TSAnyKeyword,
      j.TSUnknownKeyword,
      j.TSObjectKeyword,
      j.TSFunctionType,
      j.TSMethodSignature,
      j.TSTypeQuery,
      j.TSImportType,
    ].some(type => types.find<ASTNode>(type).length > 0) ||
    lists.some(list => j(list).find(j.TSUndefinedKeyword).length > 0)
  ) {
    return true;
  }

  const referencedNames = [
    ...references.nodes().map(({ typeName }) => text(typeName)),
    ...types
      .find(j.TSExpressionWithTypeArguments)
      .nodes()
      .map(({ expression }) => text(expression)),
  ];

  return referencedNames.some(name => {
    if (seen.has(name) || JSON_TYPES.has(name) || root.find(j.TSEnumDeclaration, { id: { name } }).length > 0) {
      return false;
    }

    seen.add(name);

    const declarations = typeDeclarationsOf(context, name);

    return declarations.length === 0 || declarations.some(declaration => mayHoldNonJson(context, declaration, seen));
  });
}

export function keepJsonCodec(context: Context, path: ASTPath<CallExpression>, [key, options]: Node[]) {
  const { hasKey, insertAt } = context;
  const types = path.node.typeParameters ?? path.node.typeArguments;

  if (types == null || key === undefined || !mayHoldNonJson(context, types)) {
    return;
  }

  const codec = 'serializer: JSON.stringify, deserializer: JSON.parse';

  if (options === undefined) {
    insertAt(spanOf(key).end, `, { ${codec} }`);
    return;
  }

  const { start, end } = spanOf(options);

  if (!j.ObjectExpression.check(options)) {
    insertAt(start, `{ ${codec}, ...`);
    insertAt(end, ' }');
    return;
  }

  const hasCodec = options.properties.some(
    property => hasKey(property, 'serializer') || hasKey(property, 'deserializer')
  );

  if (!hasCodec) {
    insertAt(start + 1, options.properties.length === 0 ? ` ${codec} ` : ` ${codec},`);
  }
}
