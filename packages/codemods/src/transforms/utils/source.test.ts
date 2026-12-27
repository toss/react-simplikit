import j from 'jscodeshift';
import { describe, expect, it } from 'vitest';

import { parseSource } from './source.ts';

describe('parseSource', () => {
  it('reads top-level await in a file without import or export', () => {
    const code = `const mobile = await import('@react-simplikit/mobile');`;

    expect(() => parseSource(code, 'input.tsx')).not.toThrow();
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

  it('does not fall back to Flow outside JavaScript files', () => {
    const code = `type Props = {| name: string |};`;

    expect(() => parseSource(code, 'flow.tsx')).toThrow(SyntaxError);
  });

  it('throws on syntax no parser can read in a .ts file', () => {
    const code = `import broken from someIdentifier;`;

    expect(() => parseSource(code, 'input.ts')).toThrow(SyntaxError);
  });

  it('throws the TSX error when the Flow fallback fails too', () => {
    const code = `const size = big as number;\nimport broken from someIdentifier;`;

    expect(() => parseSource(code, 'input.js')).toThrow('Unexpected token (2:19)');
  });
});
