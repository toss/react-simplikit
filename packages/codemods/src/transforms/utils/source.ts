import j, { type Collection, type File } from 'jscodeshift';
// @ts-expect-error: Declaration files are not included
import babylon from 'jscodeshift/parser/babylon';
// @ts-expect-error: Declaration files are not included
import tsOptions from 'jscodeshift/parser/tsOptions';

export type Span = {
  start: number;
  end: number;
};

export type Comment = Span & {
  type: string;
};

export type Splice = Span & {
  text: string;
};

export type ParsedSource = {
  code: string;
  root: Collection<File>;
  comments: Comment[];
};

type Parser = { parse: (code: string) => File & { comments: Comment[] } };

// `unambiguous` reads a file without import or export as a script, so sloppy-mode CommonJS still parses.
// `deprecatedAssertSyntax` keeps `import data from './a.json' assert { type: 'json' }` readable.
const tsPlugins: unknown[] = tsOptions.plugins.map((plugin: unknown) =>
  plugin === 'importAttributes' ? ['importAttributes', { deprecatedAssertSyntax: true }] : plugin
);
const tsParser: Parser = babylon({ ...tsOptions, sourceType: 'unambiguous', plugins: tsPlugins });
const tsxParser: Parser = babylon({ ...tsOptions, sourceType: 'unambiguous', plugins: ['jsx', ...tsPlugins] });
// jscodeshift's default Babel options read Flow and JSX.
const flowParser: Parser = babylon();

function parseFile(code: string, fileName: string) {
  if (/\.[mc]?ts$/.test(fileName)) {
    return tsParser.parse(code);
  }

  try {
    return tsxParser.parse(code);
  } catch (error) {
    if (!/\.[mc]?jsx?$/.test(fileName)) {
      throw error;
    }

    try {
      return flowParser.parse(code);
    } catch {
      throw error;
    }
  }
}

// Straight to Babel, not through recast: recast widens tabs before it records offsets, and the edits splice by offset.
export function parseSource(code: string, fileName: string): ParsedSource {
  const file = parseFile(code, fileName);

  return { code, root: j(file), comments: file.comments };
}

// Babel records the offsets on every node; ast-types leaves them out of its types.
export function spanOf(node: object): Span {
  return node as Span;
}

export function lineOf(code: string, position: number): number {
  return code.slice(0, position).split('\n').length;
}

export function applySplices(code: string, splices: readonly Splice[]) {
  return splices
    .toSorted((a, b) => b.start - a.start)
    .reduce((text, splice) => text.slice(0, splice.start) + splice.text + text.slice(splice.end), code);
}
