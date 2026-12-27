import { describe, expect, it } from 'vitest';

import { transformSource } from './transformSource.ts';

describe('transformSource — merging into an existing react-simplikit import', () => {
  it('merges several mobile imports into one target', () => {
    const input = [
      `import { useToggle } from 'react-simplikit';`,
      `import { isIOS } from '@react-simplikit/mobile';`,
      `import { isAndroid } from '@react-simplikit/mobile';`,
      ``,
    ].join('\n');

    const result = transformSource(input, 'a.ts');

    expect(result.code).toBe(`import { useToggle, isIOS, isAndroid } from 'react-simplikit';\n`);
  });

  it('merges a type-only import into a type-only target', () => {
    const input = [
      `import type { UseToggleReturn } from 'react-simplikit';`,
      `import type { SafeAreaInset } from '@react-simplikit/mobile';`,
      ``,
    ].join('\n');

    const result = transformSource(input, 'a.ts');

    expect(result.code).toBe(`import type { UseToggleReturn, SafeAreaInset } from 'react-simplikit';\n`);
  });

  it('merges an import that another statement follows on the same line', () => {
    const input = `import { useToggle } from 'react-simplikit';\nimport { isIOS } from '@react-simplikit/mobile'; const x = 1;\n`;

    const result = transformSource(input, 'a.ts');

    expect(result.code).toBe(`import { useToggle, isIOS } from 'react-simplikit';\n const x = 1;\n`);
  });

  it('merges an import that follows another statement on the same line', () => {
    const input = `import { useToggle } from 'react-simplikit'; import { isIOS } from '@react-simplikit/mobile';\n`;

    const result = transformSource(input, 'a.ts');

    expect(result.code).toBe(`import { useToggle, isIOS } from 'react-simplikit'; \n`);
  });

  it('merges an import on the last line without a trailing newline', () => {
    const input = `import { useToggle } from 'react-simplikit';\nimport { isIOS } from '@react-simplikit/mobile';`;

    const result = transformSource(input, 'a.ts');

    expect(result.code).toBe(`import { useToggle, isIOS } from 'react-simplikit';\n`);
  });

  it('adds one binding per line to a target written one per line with a trailing comma', () => {
    const input = [
      `import {`,
      `  useDebounce,`,
      `  useLoading,`,
      `} from 'react-simplikit';`,
      `import { isIOS, useKeyboardHeight } from '@react-simplikit/mobile';`,
      ``,
    ].join('\n');

    const result = transformSource(input, 'a.ts');

    expect(result.code).toBe(
      [
        `import {`,
        `  useDebounce,`,
        `  useLoading,`,
        `  isIOS,`,
        `  useKeyboardHeight,`,
        `} from 'react-simplikit';`,
        ``,
      ].join('\n')
    );
  });

  it('stays inline when the target bindings share a line under a broken-out brace', () => {
    const input = [
      `import {`,
      `  useDebounce, useLoading`,
      `} from 'react-simplikit';`,
      `import { isIOS } from '@react-simplikit/mobile';`,
      ``,
    ].join('\n');

    const result = transformSource(input, 'a.ts');

    expect(result.code).toBe(
      [`import {`, `  useDebounce, useLoading, isIOS`, `} from 'react-simplikit';`, ``].join('\n')
    );
  });

  it('drops an empty mobile import without touching the target', () => {
    const input = [
      `import { useToggle } from 'react-simplikit';`,
      `import {} from '@react-simplikit/mobile';`,
      ``,
    ].join('\n');

    const result = transformSource(input, 'a.ts');

    expect(result.code).toBe(`import { useToggle } from 'react-simplikit';\n`);
  });

  it('merges when the only comment belongs to the target line', () => {
    const input = [
      `import { useToggle } from 'react-simplikit'; // the root package`,
      `import { isIOS } from '@react-simplikit/mobile';`,
      ``,
    ].join('\n');

    const result = transformSource(input, 'a.ts');

    expect(result.code).toBe(`import { useToggle, isIOS } from 'react-simplikit'; // the root package\n`);
    expect(result.notes).toEqual([]);
  });

  it('merges under a file banner comment', () => {
    const input = [
      `/** @vitest-environment jsdom */`,
      `import { isIOS } from '@react-simplikit/mobile';`,
      `import { useToggle } from 'react-simplikit';`,
      ``,
    ].join('\n');

    const result = transformSource(input, 'a.ts');

    expect(result.code).toBe(
      [`/** @vitest-environment jsdom */`, `import { useToggle, isIOS } from 'react-simplikit';`, ``].join('\n')
    );
    expect(result.notes).toEqual([]);
  });

  it('merges above a line comment', () => {
    const input = [
      `import { useToggle } from 'react-simplikit';`,
      `import { isIOS } from '@react-simplikit/mobile';`,
      `// the first screen`,
      `const isApple = isIOS();`,
      ``,
    ].join('\n');

    const result = transformSource(input, 'a.ts');

    expect(result.code).toBe(
      [
        `import { useToggle, isIOS } from 'react-simplikit';`,
        `// the first screen`,
        `const isApple = isIOS();`,
        ``,
      ].join('\n')
    );
    expect(result.notes).toEqual([]);
  });

  it('adds a binding with the CRLF line ending the file uses', () => {
    const input = `import {\r\n  useToggle,\r\n} from 'react-simplikit';\r\nimport { isIOS } from '@react-simplikit/mobile';\r\n`;

    const result = transformSource(input, 'a.ts');

    expect(result.code).toBe(`import {\r\n  useToggle,\r\n  isIOS,\r\n} from 'react-simplikit';\r\n`);
  });
});

describe('transformSource — imports it rewrites in place instead of merging', () => {
  it('keeps a value import apart from a type-only target', () => {
    const input = [
      `import type { UseToggleReturn } from 'react-simplikit';`,
      `import { isIOS } from '@react-simplikit/mobile';`,
      ``,
    ].join('\n');

    const result = transformSource(input, 'a.ts');

    expect(result.code).toBe(
      [`import type { UseToggleReturn } from 'react-simplikit';`, `import { isIOS } from 'react-simplikit';`, ``].join(
        '\n'
      )
    );
  });

  it('keeps a namespace import on its own line, without a note', () => {
    const input = [
      `import { useToggle } from 'react-simplikit';`,
      `import * as m from '@react-simplikit/mobile';`,
      ``,
    ].join('\n');

    const result = transformSource(input, 'a.ts');

    expect(result.code).toBe(
      [`import { useToggle } from 'react-simplikit';`, `import * as m from 'react-simplikit';`, ``].join('\n')
    );
    expect(result.notes).toEqual([]);
  });

  it('does not merge into a namespace target', () => {
    const input = [
      `import * as root from 'react-simplikit';`,
      `import { isIOS } from '@react-simplikit/mobile';`,
      ``,
    ].join('\n');

    const result = transformSource(input, 'a.ts');

    expect(result.code).toBe(
      [`import * as root from 'react-simplikit';`, `import { isIOS } from 'react-simplikit';`, ``].join('\n')
    );
  });

  it('does not merge into a side-effect target', () => {
    const input = [`import 'react-simplikit';`, `import { isIOS } from '@react-simplikit/mobile';`, ``].join('\n');

    const result = transformSource(input, 'a.ts');

    expect(result.code).toBe([`import 'react-simplikit';`, `import { isIOS } from 'react-simplikit';`, ``].join('\n'));
  });

  it('never lifts an import out of an ambient module block, without a note', () => {
    const input = [
      `import { useToggle } from 'react-simplikit';`,
      `declare module 'other' {`,
      `  import { isIOS } from '@react-simplikit/mobile';`,
      `  export const c: typeof isIOS;`,
      `}`,
      ``,
    ].join('\n');

    const result = transformSource(input, 'a.ts');

    expect(result.code).toBe(
      [
        `import { useToggle } from 'react-simplikit';`,
        `declare module 'other' {`,
        `  import { isIOS } from 'react-simplikit';`,
        `  export const c: typeof isIOS;`,
        `}`,
        ``,
      ].join('\n')
    );
    expect(result.notes).toEqual([]);
  });

  it('leaves an import with a trailing comment and explains why', () => {
    const input = [
      `import { useToggle } from 'react-simplikit';`,
      `import { isIOS } from '@react-simplikit/mobile'; // only on mobile`,
      ``,
    ].join('\n');

    const result = transformSource(input, 'a.ts');

    expect(result.code).toBe(
      [
        `import { useToggle } from 'react-simplikit';`,
        `import { isIOS } from 'react-simplikit'; // only on mobile`,
        ``,
      ].join('\n')
    );
    expect(result.notes).toEqual([
      {
        line: 2,
        reason: 'Left on its own line: a comment sits on it or right above it, and merging would strand that comment.',
      },
    ]);
  });

  it('leaves an import under a line comment such as @ts-expect-error and explains why', () => {
    const input = [
      `import { useToggle } from 'react-simplikit';`,
      `// @ts-expect-error the stub has no types`,
      `import { isIOS } from '@react-simplikit/mobile';`,
      ``,
    ].join('\n');

    const result = transformSource(input, 'a.ts');

    expect(result.code).toBe(
      [
        `import { useToggle } from 'react-simplikit';`,
        `// @ts-expect-error the stub has no types`,
        `import { isIOS } from 'react-simplikit';`,
        ``,
      ].join('\n')
    );
    expect(result.notes).toEqual([
      {
        line: 3,
        reason: 'Left on its own line: a comment sits on it or right above it, and merging would strand that comment.',
      },
    ]);
  });
});
