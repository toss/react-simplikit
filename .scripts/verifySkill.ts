import glob from 'fast-glob';
import assert from 'node:assert/strict';
import * as fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

import { readCatalogNames, readDeprecatedNames } from './commands/generateSkill/catalog.ts';
import { generateSkill, PACKAGE_INDEX_FILE, SKILL_DIRECTORY } from './commands/generateSkill/index.ts';
import { collectDocTags } from './utils/collectDocTags.ts';
import { collectPublicExports } from './utils/collectPublicExports.ts';
import { getRootPath } from './utils/getRootPath.ts';

// agentskills.io: keep SKILL.md under 500 lines and the description under 1024 characters.
const MAX_SKILL_LINES = 500;
const MAX_DESCRIPTION_LENGTH = 1024;

const root = getRootPath();
const skillDirectory = path.join(root, SKILL_DIRECTORY);
const codemodSkillDirectory = path.join(root, path.dirname(SKILL_DIRECTORY), 'react-simplikit-codemod');

// The committed skill must be exactly what a fresh generation produces.
const regeneratedDirectory = await fs.mkdtemp(path.join(os.tmpdir(), 'react-simplikit-skill-'));

try {
  await generateSkill({ root, outputDirectory: regeneratedDirectory });

  const committedFiles = await listGeneratedFiles(skillDirectory);

  assert.deepEqual(
    committedFiles,
    await listGeneratedFiles(regeneratedDirectory),
    'the committed skill lists different files than `yarn skill:gen` produces — run it and commit the result'
  );

  for (const file of committedFiles) {
    assert.equal(
      await fs.readFile(path.join(skillDirectory, file), 'utf8'),
      await fs.readFile(path.join(regeneratedDirectory, file), 'utf8'),
      `${file} is out of date — run \`yarn skill:gen\` and commit the result`
    );
  }
} finally {
  await fs.rm(regeneratedDirectory, { force: true, recursive: true });
}

const skill = await readVerifiedSkill(skillDirectory, 'react-simplikit');
const codemodSkill = await readVerifiedSkill(codemodSkillDirectory, 'react-simplikit-codemod');

const constants = await fs.readFile(
  path.join(root, 'packages/codemods/src/transforms/utils/mobileToRoot/constants.ts'),
  'utf8'
);
const floor = /MIN_RUNTIME_VERSION = '(.*)'/.exec(constants)?.[1];

if (floor === undefined) {
  throw new Error(
    'MIN_RUNTIME_VERSION is missing from packages/codemods/src/transforms/utils/mobileToRoot/constants.ts'
  );
}

for (const [label, contents] of [
  ['the react-simplikit-codemod skill', codemodSkill],
  ['packages/codemods/README.md', await fs.readFile(path.join(root, 'packages/codemods/README.md'), 'utf8')],
] as const) {
  // The prose form, not a bare version: the JSON sample carries that and would stay green.
  assert.equal(
    contents.includes(`react-simplikit@${floor}`),
    true,
    `${label} never says react-simplikit@${floor} — MIN_RUNTIME_VERSION changed without the prose following`
  );
}

const publicExports = await collectPublicExports(path.join(root, PACKAGE_INDEX_FILE));
const { deprecated: deprecatedExports, noDocs: noDocsExports } = await collectDocTags(root, publicExports);
const catalogExports = publicExports.filter(name => !deprecatedExports.includes(name) && !noDocsExports.includes(name));
const exportsWithPage = publicExports.filter(name => !noDocsExports.includes(name));

assert.deepEqual(
  readCatalogNames(skill).toSorted(),
  catalogExports,
  'the catalog must link exactly the public exports that are neither @deprecated nor @no-docs — run `yarn skill:gen`'
);
assert.deepEqual(
  readDeprecatedNames(skill).toSorted(),
  deprecatedExports,
  'the Deprecated section must list exactly the exports whose JSDoc is @deprecated — run `yarn skill:gen`'
);

for (const name of exportsWithPage) {
  const page = await fs.readFile(path.join(skillDirectory, 'references', `${name}.md`), 'utf8');

  // References are one level deep: a page that links to another local page would be read as a dead link.
  assert.doesNotMatch(
    page,
    /\]\((?!https?:\/\/)[^)]*\.md/,
    `references/${name}.md must not link to another local page`
  );
  assert.equal(
    page.includes('@react-simplikit/mobile'),
    false,
    `references/${name}.md still mentions the legacy package — fix the JSDoc example and run \`yarn docs:gen ${name}\``
  );
}

// The hand-written table may only name catalog entries, or it drifts from the source.
const commonNeeds = skill.slice(skill.indexOf('## Common needs'), skill.indexOf('## Workflow'));

for (const [, token] of commonNeeds.matchAll(/`([^`]+)`/g)) {
  assert.equal(publicExports.includes(token), true, `"${token}" in the Common needs table is not a public export`);
  assert.equal(
    deprecatedExports.includes(token),
    false,
    `"${token}" in the Common needs table is @deprecated — name its replacement in template.md`
  );
  assert.equal(
    noDocsExports.includes(token),
    false,
    `"${token}" in the Common needs table is @no-docs, so the catalog has no row for it — name a documented export in template.md`
  );
}

async function readVerifiedSkill(directory: string, name: string): Promise<string> {
  const contents = await fs.readFile(path.join(directory, 'SKILL.md'), 'utf8');
  const frontmatter = /^---\n([\s\S]*?)\n---\n/.exec(contents)?.[1] ?? '';
  const description = /^description: (.*)$/m.exec(frontmatter)?.[1] ?? '';

  assert.equal(
    contents.split('\n').length <= MAX_SKILL_LINES,
    true,
    `${name}/SKILL.md must stay under ${MAX_SKILL_LINES} lines`
  );
  assert.equal(/^name: (.*)$/m.exec(frontmatter)?.[1], name, `the ${name} skill name must match its directory`);
  assert.equal(description.length > 0, true, `the ${name} skill must have a description`);
  assert.equal(
    description.length <= MAX_DESCRIPTION_LENGTH,
    true,
    `the ${name} skill description must stay under ${MAX_DESCRIPTION_LENGTH} characters`
  );

  return contents;
}

async function listGeneratedFiles(directory: string): Promise<string[]> {
  return (await glob(['SKILL.md', 'references/*.md'], { cwd: directory })).toSorted();
}
