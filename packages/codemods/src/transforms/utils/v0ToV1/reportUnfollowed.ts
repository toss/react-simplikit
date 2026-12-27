import j from 'jscodeshift';

import { MOBILE_PACKAGE_NAME, ROOT_PACKAGE_NAME } from '../constants.ts';

import { exportedName, importOf, NAMESPACE } from './bindings.ts';
import { CHANGED_EXPORTS } from './changes.ts';
import type { Context } from './createContext.ts';
import { MOCK_CALLS } from './migrateMocks.ts';

const REEXPORT_MESSAGE =
  'This file re-exports react-simplikit APIs that changed in v1. Files importing them from here are not migrated; update those by hand.';

export function reportUnfollowedImports({ root, text, report }: Context) {
  [
    ...root.find(j.ImportDeclaration, { source: { value: MOBILE_PACKAGE_NAME } }).nodes(),
    ...root.find(j.ExportAllDeclaration, { source: { value: MOBILE_PACKAGE_NAME } }).nodes(),
    ...root.find(j.ExportNamedDeclaration, { source: { value: MOBILE_PACKAGE_NAME } }).nodes(),
    ...root
      .find(j.CallExpression, { callee: { name: 'require' }, arguments: [{ value: MOBILE_PACKAGE_NAME }] })
      .nodes(),
  ].forEach(node => {
    report(node, `This file still imports ${MOBILE_PACKAGE_NAME}. Run mobile-to-root first, then run v0-to-v1 again.`);
  });

  root
    .find(j.TSImportEqualsDeclaration, { moduleReference: { expression: { value: ROOT_PACKAGE_NAME } } })
    .forEach(({ node }) => {
      report(node, '`import ... = require()` is not followed. Migrate the calls made through it by hand.');
    });

  root
    .find(j.CallExpression, { callee: { type: 'Import' }, arguments: [{ value: ROOT_PACKAGE_NAME }] })
    .filter(({ parent }) => !(j.CallExpression.check(parent.node) && MOCK_CALLS.has(text(parent.node.callee))))
    .forEach(({ node }) => {
      report(node, '`import()` is not followed. Migrate the calls made through it by hand.');
    });
}

function isChanged(exported: string | undefined) {
  return exported !== undefined && (exported === NAMESPACE || CHANGED_EXPORTS.has(exported));
}

export function reportReExports(context: Context) {
  const { root, text, report } = context;

  root.find(j.ExportNamedDeclaration).forEach(path => {
    const { node } = path;
    const isFromPackage = node.source?.value === ROOT_PACKAGE_NAME;

    if (node.source != null && !isFromPackage) {
      return;
    }

    const reExportsChanged = node.specifiers?.some(specifier => {
      const [local] = text(specifier).split(/\s/);

      return (
        specifier.type === 'ExportNamespaceSpecifier' ||
        isChanged(isFromPackage ? local : importOf(context, path, local))
      );
    });

    if (reExportsChanged === true) {
      report(node, REEXPORT_MESSAGE);
    }
  });

  [...root.find(j.ExportDefaultDeclaration).paths(), ...root.find(j.TSExportAssignment).paths()].forEach(path => {
    const value = 'declaration' in path.node ? path.node.declaration : path.node.expression;

    if (
      (j.Identifier.check(value) || j.MemberExpression.check(value)) &&
      isChanged(exportedName(context, path, value))
    ) {
      report(path.node, REEXPORT_MESSAGE);
    }
  });
}

export function reportExportAll({ root, report }: Context) {
  root.find(j.ExportAllDeclaration, { source: { value: ROOT_PACKAGE_NAME } }).forEach(({ node }) => {
    report(
      node,
      'This file re-exports all of react-simplikit. Files importing from here are not migrated; update those by hand.'
    );
  });
}
