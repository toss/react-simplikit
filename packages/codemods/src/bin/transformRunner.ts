import execa from 'execa';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { basename, dirname, join, resolve } from 'node:path';
import prompts from 'prompts';
import semver from 'semver';

import { ROOT_PACKAGE_NAME } from '../transforms/utils/constants.ts';

export const TRANSFORMER_INQUIRER_CHOICES = [
  {
    title: 'mobile-to-root',
    description: 'Migrate @react-simplikit/mobile imports and dependencies to react-simplikit',
    rewritesPackageJson: true,
    nextSteps: [
      'Act on every REP line above by hand.',
      'Reinstall (npm install, yarn or pnpm install) so the lockfile drops @react-simplikit/mobile.',
      'Run your formatter or linter fix on the changed files: import order rules sort react-simplikit elsewhere.',
    ],
  },
  {
    title: 'v0-to-v1',
    description: 'Migrate react-simplikit v0 call sites to the v1 API',
    rewritesPackageJson: false,
    nextSteps: [
      'Act on every REP line above by hand.',
      'Upgrade react-simplikit to ^1 with your package manager.',
      'Run your formatter and your type checker: in TypeScript it flags most calls left in their v0 shape.',
      'Check the behavior changes no codemod can make: https://react-simplikit.slash.page/migrating-to-v1',
    ],
  },
];

const IGNORED_FOLDERS = ['node_modules', 'dist', 'build', 'out', 'coverage', '.next', '.yarn', '.git'];

const IGNORE_PATTERNS = [...IGNORED_FOLDERS.map(folder => `**/${folder}/**`), '**/.pnp.*'];

const EXTENSIONS = ['tsx', 'ts', 'mts', 'cts', 'jsx', 'js', 'mjs', 'cjs'];

// Through the package's own bin file, not `.bin/jscodeshift`: Yarn PnP installs have no `.bin` folder.
export const jscodeshiftExecutable = require.resolve('jscodeshift/bin/jscodeshift.js');
export const transformerDirectory = join(__dirname, '../', '../', 'dist', 'transforms');

type TransformRunnerOptions = {
  dry?: boolean;
  print?: boolean;
  force?: boolean;
  from?: string;
  jscodeshift?: string;
};

function onCancel() {
  process.exit(1);
}

function exitWithError(...lines: string[]): never {
  console.error(lines.join('\n'));
  process.exit(1);
}

async function exitIfGitDirty(cwd: string, force: boolean | undefined) {
  const git = await execa('git', ['status', '--porcelain'], { cwd, env: { LC_ALL: 'C' }, reject: false });
  const outsideRepository = git.exitCode === undefined || git.stderr.includes('not a git repository');

  if (outsideRepository || (!git.failed && git.stdout === '')) {
    return;
  }

  if (force !== true) {
    exitWithError(
      git.failed
        ? `Could not read the git status: ${git.stderr.trim()}`
        : 'Before we continue, please stash or commit your git changes.',
      'You may use the --force flag to override this safety check.'
    );
  }

  console.warn('WARNING: Git directory is not clean. Forcibly continuing.');
}

function packageFoldersIn(folder: string): string[] {
  const nested = readdirSync(folder, { withFileTypes: true })
    .filter(entry => entry.isDirectory() && !IGNORED_FOLDERS.includes(entry.name))
    .flatMap(({ name }) => packageFoldersIn(join(folder, name)));

  return existsSync(join(folder, 'package.json')) ? [folder, ...nested] : nested;
}

function installedVersionFor(folder: string): string | undefined {
  try {
    return createRequire(join(folder, 'package.json'))(`${ROOT_PACKAGE_NAME}/package.json`).version;
  } catch {
    return undefined;
  }
}

function detectVersionOrExit(cwd: string, packageFolders: string[]) {
  const versions = [...new Set([cwd, ...packageFolders].map(installedVersionFor))].filter(
    version => version !== undefined
  );
  const unmetFolder = packageFolders.find(folder => {
    const manifest = readFileSync(join(folder, 'package.json'), 'utf8');
    const range = /"react-simplikit"\s*:\s*"([^"]*)"/.exec(manifest)?.[1];
    const installed = installedVersionFor(folder);

    return (
      range !== undefined &&
      (installed === undefined || (semver.validRange(range) !== null && !semver.satisfies(installed, range)))
    );
  });
  const [version] = versions;
  const howToContinue = 'Pass the version you upgrade from with --from <version>, such as --from 0.0.42.';

  if (unmetFolder !== undefined) {
    exitWithError(
      `Could not find the ${ROOT_PACKAGE_NAME} version that ${join(unmetFolder, 'package.json')} asks for.`,
      howToContinue
    );
  }

  if (version === undefined) {
    exitWithError(`Could not find an installed ${ROOT_PACKAGE_NAME} from ${cwd}.`, howToContinue);
  }

  if (versions.length > 1) {
    exitWithError(
      `Found more than one installed ${ROOT_PACKAGE_NAME} version: ${versions.sort(semver.compare).join(', ')}.`,
      'Run the transform on each workspace separately, or pass one version for all of them with --from <version>.'
    );
  }

  if (semver.major(version) > 0) {
    exitWithError(`${ROOT_PACKAGE_NAME} ${version} is installed, which is not a v0 version.`, howToContinue);
  }

  console.log(
    `Migrating from the installed ${ROOT_PACKAGE_NAME} ${version}. Pass --from <version> if you upgrade from another one.`
  );

  return version;
}

export async function transformRunner(transform?: string, path?: string, options: TransformRunnerOptions = {}) {
  // Without a terminal the prompt never gets an answer, and Node would exit 0 having done nothing.
  if ((transform === undefined || path === undefined) && process.stdin.isTTY !== true) {
    exitWithError(
      'Pass both the transform and the path when not running in a terminal, for example:',
      '  npx @react-simplikit/codemods mobile-to-root .'
    );
  }

  const transformer: string =
    transform ??
    (
      await prompts(
        {
          type: 'select',
          name: 'transformer',
          message: 'Which transform would you like to apply?',
          choices: TRANSFORMER_INQUIRER_CHOICES.map(({ title, description }) => ({ title, description, value: title })),
        },
        { onCancel }
      )
    ).transformer;

  const choice = TRANSFORMER_INQUIRER_CHOICES.find(({ title }) => title === transformer);

  if (choice === undefined) {
    exitWithError(
      'Invalid transform choice, pick one of:',
      ...TRANSFORMER_INQUIRER_CHOICES.map(({ title }) => `- ${title}`)
    );
  }

  const directory: string =
    path ??
    (
      await prompts(
        {
          type: 'text',
          name: 'path',
          message: 'On which files or directory should the codemods be applied?',
          initial: '.',
        },
        { onCancel }
      )
    ).path;

  if (options.from !== undefined && semver.valid(options.from) === null) {
    exitWithError(`Invalid --from version: ${options.from}. Pass a full version, such as 0.0.42.`);
  }

  const target = resolve(directory);
  const stats = statSync(target, { throwIfNoEntry: false });

  if (stats === undefined) {
    exitWithError(`Path not found: ${directory}`);
  }

  // jscodeshift matches ignore patterns against the whole path, so a `build` or `dist` parent folder would hide every file.
  const cwd = stats.isDirectory() ? target : dirname(target);

  const from =
    transformer === 'v0-to-v1' && options.from === undefined
      ? detectVersionOrExit(cwd, stats.isDirectory() ? packageFoldersIn(cwd) : [])
      : options.from;

  if (options.dry !== true) {
    await exitIfGitDirty(cwd, options.force);
  }

  const args = [
    ...(options.dry === true ? ['--dry'] : []),
    ...(options.print === true ? ['--print'] : []),
    ...(from !== undefined ? [`--from=${from}`] : []),
    '--no-babel',
    '--fail-on-error',
    ...IGNORE_PATTERNS.map(pattern => `--ignore-pattern=${pattern}`),
    `--extensions=${[...EXTENSIONS, ...(choice.rewritesPackageJson ? ['json'] : [])].join(',')}`,
    ...(options.jscodeshift ?? '').split(/\s+/).filter(flag => flag !== ''),
    '--transform',
    join(transformerDirectory, `${transformer}.cjs`),
    stats.isDirectory() ? '.' : basename(target),
  ];

  console.log(`Executing command: jscodeshift ${args.join(' ')}`);

  const result = await execa(process.execPath, [jscodeshiftExecutable, ...args], {
    cwd,
    stdio: 'inherit',
    reject: false,
  });

  if (result.failed) {
    process.exit(1);
  }

  if (options.dry !== true) {
    console.log(['', 'Next steps:', ...choice.nextSteps.map((step, index) => `  ${index + 1}. ${step}`)].join('\n'));
  }
}
