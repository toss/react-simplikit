import j, { type CallExpression, type ImportDeclaration } from 'jscodeshift';

import { MOBILE_PACKAGE_NAME } from '../constants.ts';
import { type ParsedSource, type Span, spanOf } from '../source.ts';

export type SpecifierHit = {
  literal: Span;
  declaration: ImportDeclaration | undefined;
};

const MOCK_OBJECTS = new Set(['vi', 'jest']);

const MOCK_METHODS = new Set([
  'mock',
  'doMock',
  'unmock',
  'dontMock',
  'requireActual',
  'requireMock',
  'importActual',
  'importMock',
  'doUnmock',
  'deepUnmock',
  'setMock',
  'createMockFromModule',
  'genMockFromModule',
]);

function mobileSpecifierOf(node: object | null | undefined): Span | undefined {
  if (j.StringLiteral.check(node)) {
    return node.value === MOBILE_PACKAGE_NAME ? spanOf(node) : undefined;
  }

  if (j.TemplateLiteral.check(node) && node.expressions.length === 0) {
    return node.quasis[0]?.value.cooked === MOBILE_PACKAGE_NAME ? spanOf(node) : undefined;
  }

  return undefined;
}

function takesModuleSpecifier(callee: CallExpression['callee']) {
  if (callee.type === 'Import') {
    return true;
  }

  if (j.Identifier.check(callee)) {
    return callee.name === 'require';
  }

  if (
    !j.MemberExpression.check(callee) ||
    callee.computed === true ||
    !j.Identifier.check(callee.object) ||
    !j.Identifier.check(callee.property)
  ) {
    return false;
  }

  const object = callee.object.name;
  const method = callee.property.name;

  return (object === 'require' && method === 'resolve') || (MOCK_OBJECTS.has(object) && MOCK_METHODS.has(method));
}

export function collectSpecifiers({ root }: ParsedSource): SpecifierHit[] {
  const hits: SpecifierHit[] = [];

  function add(node: object | null | undefined, declaration?: ImportDeclaration) {
    const literal = mobileSpecifierOf(node);

    if (literal !== undefined) {
      hits.push({ literal, declaration });
    }
  }

  root.find(j.ImportDeclaration).forEach(path => add(path.node.source, path.node));
  root.find(j.ExportNamedDeclaration).forEach(path => add(path.node.source));
  root.find(j.ExportAllDeclaration).forEach(path => add(path.node.source));
  root.find(j.TSImportType).forEach(path => add(path.node.argument));
  root.find(j.TSExternalModuleReference).forEach(path => add(path.node.expression));
  root.find(j.CallExpression).forEach(path => {
    if (takesModuleSpecifier(path.node.callee)) {
      add(path.node.arguments[0]);
    }
  });

  return hits;
}
