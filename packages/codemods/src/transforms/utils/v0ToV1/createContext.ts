import j, { type API, type FileInfo } from 'jscodeshift';
import semver from 'semver';

import { ROOT_PACKAGE_NAME } from '../constants.ts';
import { lineOf, parseSource, spanOf, type Splice } from '../source.ts';

import { collectUnscopedBindings, NAMESPACE } from './bindings.ts';
import type { Node } from './nodes.ts';

export type Context = ReturnType<typeof createContext>;

export function createContext(file: FileInfo, api: API, from: string | undefined) {
  const code = file.source;
  const { root, comments } = parseSource(code, file.path);
  const splices: Splice[] = [];
  const imports = new Map<unknown, string>();
  const locals = new Set<string>();

  function text(node: Node) {
    const { start, end } = spanOf(node);

    return code.slice(start, end);
  }

  function keyName(key: Node) {
    return j.StringLiteral.check(key) ? key.value : text(key);
  }

  function replace(start: number, end: number, value: string) {
    splices.push({ start, end, text: value });
  }

  root.find(j.CatchClause, { param: null }).forEach(({ node }) => {
    node.param = j.identifier('');
  });

  root.find(j.ImportDeclaration, { source: { value: ROOT_PACKAGE_NAME } }).forEach(({ node }) => {
    node.specifiers?.forEach(specifier => {
      imports.set(specifier.local, specifier.type === 'ImportSpecifier' ? text(specifier.imported) : NAMESPACE);
      locals.add(String(specifier.local?.name));
    });
  });

  root
    .find(j.VariableDeclarator, { init: { callee: { name: 'require' }, arguments: [{ value: ROOT_PACKAGE_NAME }] } })
    .forEach(path => {
      const { id } = path.node;

      if (j.Identifier.check(id)) {
        imports.set(id, NAMESPACE);
        locals.add(id.name);
      }

      if (j.ObjectPattern.check(id)) {
        j(path)
          .find(j.ObjectProperty, { key: { type: 'Identifier' }, value: { type: 'Identifier' } })
          .forEach(({ node }) => {
            imports.set(node.value, text(node.key));
            locals.add(text(node.value));
          });
      }
    });

  return {
    code,
    eol: code.includes('\r\n') ? '\r\n' : '\n',
    root,
    comments,
    splices,
    imports,
    locals,
    unscoped: collectUnscopedBindings(root),
    usedNames: new Set(
      root
        .find(j.Identifier)
        .nodes()
        .map(({ name }) => name)
    ),
    effectName: '',
    isTypeScript: /\.[mc]?tsx?$/.test(file.path),
    isUpgradingFromBefore: (version: string) => from !== undefined && semver.lt(from, version),
    text,
    keyName,
    hasKey: (property: Node, name: string) => 'key' in property && keyName(property.key) === name,
    containsComment(node: Node) {
      const { start, end } = spanOf(node);

      return comments.some(comment => comment.start >= start && comment.end <= end);
    },
    replace,
    replaceNode(node: Node, value: string) {
      const { start, end } = spanOf(node);

      replace(start, end, value);
    },
    insertAt: (position: number, value: string) => replace(position, position, value),
    report: (node: Node, message: string) => api.report(`line ${lineOf(code, spanOf(node).start)}: ${message}`),
  };
}
