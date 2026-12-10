import j from 'jscodeshift';
import { describe, expect, it } from 'vitest';

import { lineOf, parseSource } from './source.ts';

describe('parseSource', () => {
  it('parses an angle-bracket cast in a .ts file', () => {
    const code = 'const a = <number>b;';

    expect(() => parseSource(code, 'a.ts')).not.toThrow();
  });

  it('parses JSX in a .js file', () => {
    const code = 'const a = <div />;';

    expect(() => parseSource(code, 'a.js')).not.toThrow();
  });

  it('reads a file without import or export as a sloppy-mode script', () => {
    const code = `var m = require('@react-simplikit/mobile');\nvar octal = 010;\n`;

    const { root } = parseSource(code, 'legacy.js');

    expect(
      root
        .find(j.StringLiteral)
        .nodes()
        .map(node => node.value)
    ).toEqual(['@react-simplikit/mobile']);
  });

  it('reads the deprecated import assertion syntax', () => {
    const code = `import data from './a.json' assert { type: 'json' };\nimport { isIOS } from '@react-simplikit/mobile';\n`;

    const { root } = parseSource(code, 'input.ts');

    expect(
      root
        .find(j.ImportDeclaration)
        .nodes()
        .map(node => node.source.value)
    ).toEqual(['./a.json', '@react-simplikit/mobile']);
  });

  it('falls back to Flow for a .js file the TSX parser rejects', () => {
    const code = `// @flow\nimport { isIOS } from '@react-simplikit/mobile';\ntype Props = {| name: string |};\n`;

    const { root } = parseSource(code, 'flow.js');

    expect(
      root
        .find(j.ImportDeclaration)
        .nodes()
        .map(node => node.source.value)
    ).toEqual(['@react-simplikit/mobile']);
  });

  it('does not fall back to Flow outside JavaScript files', () => {
    const code = `type Props = {| name: string |};`;

    expect(() => parseSource(code, 'flow.tsx')).toThrow(SyntaxError);
  });

  it('throws on syntax no parser can read in a .ts file', () => {
    const code = `import broken from someIdentifier;`;

    expect(() => parseSource(code, 'input.ts')).toThrow(SyntaxError);
  });

  it('throws the TSX error when the Flow fallback fails too', () => {
    const code = `import broken from someIdentifier;`;

    expect(() => parseSource(code, 'input.js')).toThrow(SyntaxError);
  });
});

describe('lineOf', () => {
  it('reports line 1 for the first character', () => {
    const code = 'const a = 1;\nconst b = 2;\n';

    expect(lineOf(code, 0)).toBe(1);
  });

  it('counts the lines before the position', () => {
    const code = 'const a = 1;\nconst b = 2;\n';

    expect(lineOf(code, 13)).toBe(2);
  });
});
