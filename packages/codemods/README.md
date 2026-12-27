# @react-simplikit/codemods

[![npm version](https://img.shields.io/npm/v/@react-simplikit/codemods.svg)](https://www.npmjs.com/package/@react-simplikit/codemods)
[![MIT License](https://img.shields.io/badge/license-MIT-blue.svg)](https://github.com/toss/react-simplikit/blob/main/LICENSE)

Codemods that update a codebase for a `react-simplikit` upgrade. They run on [jscodeshift](https://github.com/facebook/jscodeshift).

| Transform                           | What it does                                                             |
| ----------------------------------- | ------------------------------------------------------------------------ |
| [`mobile-to-root`](#mobile-to-root) | Replaces `@react-simplikit/mobile` with the `react-simplikit` root entry |
| [`v0-to-v1`](#v0-to-v1)             | Rewrites calls to the `react-simplikit` v0 API to the v1 API             |

## Usage

The codemods require Node.js 22 or later. They rewrite files in place, so **commit or stash your work first**. Then run the command from your project's folder.

```shell
npx @react-simplikit/codemods@latest <transform> <path>
```

| Option                        | Meaning                                                                                                            |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `-d, --dry`                   | Report what would change without writing anything                                                                  |
| `-p, --print`                 | Print the transformed files to stdout                                                                              |
| `-f, --force`                 | Run even when the git repository has uncommitted changes or its status cannot be read                              |
| `--from <version>`            | `v0-to-v1` only: the `react-simplikit` version you upgrade from, such as `0.0.42` (default: the installed version) |
| `-j, --jscodeshift <options>` | Pass options to jscodeshift, such as `--jscodeshift="--cpus=2 --ignore-pattern=**/legacy/**"`                      |
| `-v, --version`               | Print the version                                                                                                  |
| `-h, --help`                  | Print the help                                                                                                     |

If `<transform>` or `<path>` is missing, the command asks for it in a terminal and exits with `1` anywhere else, such as in CI.

Folders named `node_modules`, `dist`, `build`, `out`, `coverage`, `.next`, `.yarn` or `.git`, and `.pnp.*` files, are always skipped.

## Output

- `ERR`: The file could not be transformed and was left as it is. The other files are still migrated.
- `REP`: The codemod left something for you to check by hand. The line shows the file and what to check, and the line number for a source file.

A summary and the next steps follow. The command exits with `1` when a file failed, when the transform or the path does not exist, when the git check fails without `--force`, when `v0-to-v1` runs without `--from` and does not find exactly one installed v0 version, or when a prompt is cancelled.

## `mobile-to-root`

Use this transform when your project imports `@react-simplikit/mobile`, which was merged into `react-simplikit`. It updates imports, exports, `require` calls, mocks and the dependencies in every `package.json`. Running it twice is safe.

```shell
npx @react-simplikit/codemods@latest mobile-to-root .
```

After the run:

1. Check every `REP` line by hand.
2. Run `npm install` without a package name. `npm install react-simplikit` would replace the version range the codemod wrote.
3. Run your formatter or lint fix, because the order of imports may have changed.

The root entry exports the `SafeAreaInset` type only in `react-simplikit@0.2.0` and later, so the codemod raises a version range that allows an older version.

It does not update or report mentions of the package in comments and Markdown files. An import inside a `declare module` block, or one that binds a default or a namespace, points at `react-simplikit` but stays separate from your other imports.

## `v0-to-v1`

Use this transform when you upgrade `react-simplikit` from v0 to v1. If your project imports `@react-simplikit/mobile`, run `mobile-to-root` first.

```shell
npx @react-simplikit/codemods@latest v0-to-v1 .
```

It reads the installed `react-simplikit` version and keeps the timing of your callbacks. Pass the version you upgrade from yourself, as in `--from 0.0.42`, if you ran `mobile-to-root`, which can raise the installed version, or if the codemod finds no installed version or finds v1. If it finds more than one version, run it on each workspace separately.

The [migration guide](https://react-simplikit.slash.page/migrating-to-v1.html) lists every rewrite, explains what `--from` keeps, and covers the behavior changes to check by hand.

Run it once, on v0 code. Running it again on its own output changes nothing, but it can rewrite code that you already moved to v1 by hand.

After the run, check every `REP` line, upgrade `react-simplikit` to `^1`, then run your formatter and your type checker. In TypeScript, the type checker flags most calls left in their v0 shape. It doesn't flag v0 keys inside a spread, a `timeThreshold` in an object typed `ComponentProps<typeof ImpressionArea>`, or mocks.

### Forms it skips without a report

Search for these forms yourself.

- `simplikit['useTimeout']` and `simplikit?.useTimeout`
- The namespace passed along whole, as in `const { useTimeout } = simplikit`
- A CommonJS export of the namespace, as in `module.exports = simplikit`
- A `require` in any form other than `const simplikit = require('react-simplikit')` or `const { useTimeout, useInterval: tick } = require('react-simplikit')`, such as one wrapped in a type assertion, assigned after its declaration or destructured with a default value
- With React Compiler, when you upgrade from a version before 0.3.0, options that `useIntersectionObserver` receives as a spread, as in `{ ...options }`. They are not observed again when only the identity of `options` changes
