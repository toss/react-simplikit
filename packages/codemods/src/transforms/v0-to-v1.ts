import type { API, FileInfo } from 'jscodeshift';

import { ROOT_PACKAGE_NAME } from './utils/constants.ts';
import { applySplices } from './utils/source.ts';
import { createContext } from './utils/v0ToV1/createContext.ts';
import { migrateCalls } from './utils/v0ToV1/migrateCalls.ts';
import { collectStyledAreas, migrateImpressionAreas } from './utils/v0ToV1/migrateImpressionArea.ts';
import { migrateMocks } from './utils/v0ToV1/migrateMocks.ts';
import { migrateValueUses } from './utils/v0ToV1/migrateValueUses.ts';
import { reportExportAll, reportReExports, reportUnfollowedImports } from './utils/v0ToV1/reportUnfollowed.ts';

export default function transform(file: FileInfo, api: API, { from }: { from?: string } = {}) {
  if (!file.source.includes(ROOT_PACKAGE_NAME)) {
    return file.source;
  }

  const context = createContext(file, api, from);

  reportUnfollowedImports(context);
  reportReExports(context);
  migrateMocks(context);
  reportExportAll(context);

  if (context.imports.size > 0) {
    migrateCalls(context);

    const styledAreas = collectStyledAreas(context);

    migrateImpressionAreas(context, styledAreas.ids);
    migrateValueUses(context, styledAreas.calls);
  }

  return applySplices(context.code, context.splices);
}
