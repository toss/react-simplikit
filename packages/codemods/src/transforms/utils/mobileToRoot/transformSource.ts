import { MOBILE_PACKAGE_NAME, ROOT_PACKAGE_NAME } from '../constants.ts';
import { applySplices, lineOf, parseSource } from '../source.ts';

import { collectSpecifiers } from './collectSpecifiers.ts';
import { buildMergeSplices } from './mergeImports.ts';

export function transformSource(code: string, fileName: string) {
  if (!code.includes(MOBILE_PACKAGE_NAME)) {
    return { code, notes: [] };
  }

  const parsed = parseSource(code, fileName);
  const hits = collectSpecifiers(parsed);
  const merge = buildMergeSplices(parsed, hits);
  const rewrites = hits
    .filter(({ declaration }) => declaration === undefined || !merge.mergedDeclarations.has(declaration))
    .map(({ literal }) => ({ start: literal.start + 1, end: literal.end - 1, text: ROOT_PACKAGE_NAME }));
  const output = applySplices(code, [...merge.splices, ...rewrites]);
  const notes = [...merge.notes];
  const leftover = output.indexOf(MOBILE_PACKAGE_NAME);

  if (leftover !== -1) {
    notes.push({
      line: lineOf(output, leftover),
      reason: `This file names ${MOBILE_PACKAGE_NAME} somewhere it could not be rewritten as an import. Check it by hand.`,
    });
  }

  return { code: output, notes };
}
