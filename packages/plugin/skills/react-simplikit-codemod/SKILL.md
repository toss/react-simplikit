---
name: react-simplikit-codemod
description: Runs the react-simplikit upgrade codemods. mobile-to-root moves a codebase off the deprecated @react-simplikit/mobile package onto the react-simplikit root entry; v0-to-v1 rewrites react-simplikit v0 call sites to the v1 API. Use when a project still imports @react-simplikit/mobile, when an install warns that the package is deprecated, when upgrading react-simplikit from v0 to v1, or when someone asks how to do either.
license: MIT
metadata:
  author: toss
---

# react-simplikit-codemod

## When to use this

| Transform        | Run it when                                                                                                       |
| ---------------- | ----------------------------------------------------------------------------------------------------------------- |
| `mobile-to-root` | The project imports `@react-simplikit/mobile`, which is deprecated. Every export now ships from `react-simplikit` |
| `v0-to-v1`       | The project depends on `react-simplikit` `0.x` and is upgrading to `^1`                                           |

Run `mobile-to-root` before `v0-to-v1` when both apply. Do **not** run either when its condition does not hold, or when the user only asked a question about the migration — answer from this file instead.

## Preconditions

- Node.js 22 or later.
- The working tree is committed or stashed. This command rewrites files in place and has no undo of its own, so outside `--dry` it refuses to run on uncommitted changes and exits `1`. Pass `--force` only when the user has said to run on a dirty tree.

## Commands

Always pass both the transform and the path. Without a terminal to ask in, the CLI exits `1` when either is missing.

Preview first — this writes nothing:

```bash
npx @react-simplikit/codemods@latest <transform> . --dry
```

Apply:

```bash
npx @react-simplikit/codemods@latest <transform> .
```

`v0-to-v1` reads the installed `react-simplikit` version and keeps running callbacks when that version did. It exits `1` without changing files when it finds no installed version, a workspace whose version it cannot find, more than one version, or v1. With more than one version, run it on each workspace separately. Otherwise, or when you reinstalled after `mobile-to-root` raised the version, pass the version the code was written for:

```bash
npx @react-simplikit/codemods@latest v0-to-v1 . --from 0.0.42
```

Limit it to one directory:

```bash
npx @react-simplikit/codemods@latest <transform> src
```

`--print` also writes each transformed file to stdout. To skip extra paths, hand jscodeshift its own option: `--jscodeshift="--ignore-pattern=**/legacy/**"`. `mobile-to-root` also rewrites `package.json` and has no flag to leave it alone; narrow the path argument instead. `v0-to-v1` never touches `package.json`. `node_modules`, `dist`, `build`, `out`, `coverage`, `.next`, `.yarn`, `.git` and `.pnp.*` are always skipped. `mobile-to-root` is safe to run twice. Running `v0-to-v1` again on its own output changes nothing, but it can rewrite code already moved to v1 by hand, so run it once on v0 code.

## Reading the output

The run is jscodeshift's, so its lines follow jscodeshift's format:

- ` ERR <file> Transformation error (...)`, followed by the error's stack — the file could not be parsed or transformed. It was left untouched
- ` REP <file> <message>` — a manual follow-up. In a source file the message starts with `line <n>:`. For `v0-to-v1` it names a call left in its v0 shape: options passed as a variable or spread, arguments passed as a spread or a comma expression to a hook whose arguments change, a `useInterval` delay that may be an options object, a comment or parentheses between the arguments it moves into an options object, a `subscribeKeyboardHeight` call without `immediate`, when upgrading from an older version a `useInterval`, `useIntersectionObserver` or `useVisibilityEvent` call whose callback v1 runs less often, an `edges` value or computed key it cannot read, spread props on `<ImpressionArea>` that may hold a `timeThreshold` it cannot place, a destructuring that holds a comment, a mock of `react-simplikit` it cannot read or a `spyOn` of a changed API, a changed API used as a value instead of called or rendered (`const alias = useTimeout`, an exported `styled(ImpressionArea)`), a state hook whose return value is not destructured in place or a `useCounter` destructuring that reads `count` twice, a value type argument such as `useDebouncedCallback<string>(options)` whose options are a variable, a re-export of a changed API or `export *` of the package, an `import ... = require()` or `import()` it does not follow, or a file that still imports or re-exports `@react-simplikit/mobile`. For `mobile-to-root` it names either an import the codemod deliberately left on its own (a comment sits on it or right above it) or a mention of the package it could not rewrite, such as a `moduleNameMapper` entry or a subpath import. In a `package.json` it names a field to check by hand: an `overrides` or `resolutions` entry it did not edit, a dependency whose `workspace:`/`catalog:`/`file:` spec it could not check, or a mention outside the dependency fields
- `Results:` with counts of `errors`, `unmodified`, `skipped` and `ok` — `ok` is the number of files rewritten
- `Next steps:` — printed after every run except a dry run. It repeats the steps under **After `<transform>`** below

## After `v0-to-v1`

1. Act on every `REP` line by hand. The message says what to change, such as `Change delay to delayMs`.
2. Upgrade `react-simplikit` to `^1`, then run the formatter and the type checker. In TypeScript it flags most calls left in their v0 shape, but not v0 keys inside a spread or mocked return values.
3. Tell the user about the behavior changes no codemod can make: browser hooks (`useScrollDirection`, `useVisualViewport`, `useNetworkStatus`, `usePageVisibility`, `useSafeAreaInset`) return a fixed value on the first render, `useStorageState` throws on values JSON cannot hold, `subscribeKeyboardHeight` calls back right after subscribing, `useDebouncedCallback`/`useThrottledCallback` no longer skip a repeated value, `usePrevious` compares with `Object.is`, `useGeolocation` restarts a `startTracking()` watch when its options change, and `useImpressionRef`/`ImpressionArea` report a new start after effects run again.

## After `mobile-to-root`

1. Act on every `REP` line by hand. Read the reason first: merging an import the codemod left on its own can strand the comment that sits on it.
2. Run a bare `npm install` (or the equivalent) so the lockfile drops the old package. Do not run `npm install react-simplikit` — it would overwrite the range the codemod just wrote.
3. Run the project's formatter or linter fix (`eslint --fix`, say) on the changed files. Import-order rules place `react-simplikit` differently from `@react-simplikit/mobile`, so a sorted import block is usually out of order after the run.
4. Require `react-simplikit@0.2.0` or newer — the first release re-exporting the `SafeAreaInset` type from the root entry. An existing range below that floor is raised automatically; a `workspace:`/`catalog:`/`file:` protocol is kept and reported instead.

## Failure handling

| Exit code | What to do                                                                                                                                                                                                                                                                                        |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `1`       | The transform name or the path was wrong, or the git repository has uncommitted changes or an unreadable status, or `v0-to-v1` needs `--from` — stderr says which. Otherwise some files could not be processed — they are the `ERR` lines, and every other file was migrated. Fix those and rerun |
| `0`       | Done. Review the diff                                                                                                                                                                                                                                                                             |

A file that imports the same name twice — once from each package, say — fails to parse. Remove the duplicate import and rerun.
