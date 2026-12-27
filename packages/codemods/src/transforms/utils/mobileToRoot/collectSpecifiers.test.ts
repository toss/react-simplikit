import { describe, expect, it } from 'vitest';

import { parseSource } from '../source.ts';

import { collectSpecifiers } from './collectSpecifiers.ts';

// The source text of every specifier found, quotes included, so a test shows exactly what would be rewritten.
function specifiersIn(code: string, fileName = 'input.tsx') {
  return collectSpecifiers(parseSource(code, fileName)).map(hit => code.slice(hit.literal.start, hit.literal.end));
}

describe('collectSpecifiers — vitest and jest functions that take a module', () => {
  it('finds vi.doMock', () => {
    const code = `vi.doMock('@react-simplikit/mobile');`;

    expect(specifiersIn(code)).toEqual([`'@react-simplikit/mobile'`]);
  });

  it('finds vi.unmock', () => {
    const code = `vi.unmock('@react-simplikit/mobile');`;

    expect(specifiersIn(code)).toEqual([`'@react-simplikit/mobile'`]);
  });

  it('finds vi.importMock', () => {
    const code = `vi.importMock('@react-simplikit/mobile');`;

    expect(specifiersIn(code)).toEqual([`'@react-simplikit/mobile'`]);
  });

  it('finds vi.doUnmock', () => {
    const code = `vi.doUnmock('@react-simplikit/mobile');`;

    expect(specifiersIn(code)).toEqual([`'@react-simplikit/mobile'`]);
  });

  it('finds jest.dontMock', () => {
    const code = `jest.dontMock('@react-simplikit/mobile');`;

    expect(specifiersIn(code)).toEqual([`'@react-simplikit/mobile'`]);
  });

  it('finds jest.requireMock', () => {
    const code = `jest.requireMock('@react-simplikit/mobile');`;

    expect(specifiersIn(code)).toEqual([`'@react-simplikit/mobile'`]);
  });

  it('finds jest.setMock', () => {
    const code = `jest.setMock('@react-simplikit/mobile', {});`;

    expect(specifiersIn(code)).toEqual([`'@react-simplikit/mobile'`]);
  });

  it('finds jest.createMockFromModule', () => {
    const code = `jest.createMockFromModule('@react-simplikit/mobile');`;

    expect(specifiersIn(code)).toEqual([`'@react-simplikit/mobile'`]);
  });

  it('finds jest.genMockFromModule', () => {
    const code = `jest.genMockFromModule('@react-simplikit/mobile');`;

    expect(specifiersIn(code)).toEqual([`'@react-simplikit/mobile'`]);
  });

  it('finds jest.deepUnmock', () => {
    const code = `jest.deepUnmock('@react-simplikit/mobile');`;

    expect(specifiersIn(code)).toEqual([`'@react-simplikit/mobile'`]);
  });
});

describe('collectSpecifiers — what it leaves alone', () => {
  it('ignores mock on another object', () => {
    const code = `other.mock('@react-simplikit/mobile');`;

    expect(specifiersIn(code)).toEqual([]);
  });

  it('ignores a vi method that does not take a module', () => {
    const code = `vi.spyOn('@react-simplikit/mobile');`;

    expect(specifiersIn(code)).toEqual([]);
  });

  it('ignores a nested member call', () => {
    const code = `a.b.mock('@react-simplikit/mobile');`;

    expect(specifiersIn(code)).toEqual([]);
  });

  it('ignores a computed member call', () => {
    const code = `vi['mock']('@react-simplikit/mobile');`;

    expect(specifiersIn(code)).toEqual([]);
  });

  it('ignores the function that another call returns', () => {
    const code = `createRequire(import.meta.url)('@react-simplikit/mobile');`;

    expect(specifiersIn(code, 'input.mjs')).toEqual([]);
  });

  it('ignores a call without arguments', () => {
    const code = `require();`;

    expect(specifiersIn(code, 'input.cjs')).toEqual([]);
  });

  it('ignores a template literal with substitutions', () => {
    const code = 'require(`@react-simplikit/mobile${suffix}`);';

    expect(specifiersIn(code, 'input.cjs')).toEqual([]);
  });

  it('ignores a template literal naming another package', () => {
    const code = 'const m = require(`react-simplikit`);';

    expect(specifiersIn(code, 'input.cjs')).toEqual([]);
  });

  it('ignores an import type of another package', () => {
    const code = `type X = import('react').FC;`;

    expect(specifiersIn(code, 'input.ts')).toEqual([]);
  });
});
