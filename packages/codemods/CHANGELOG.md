# @react-simplikit/codemods

## 1.1.1

### Patch Changes

- [#692](https://github.com/toss/react-simplikit/pull/692) [`74fe8e5`](https://github.com/toss/react-simplikit/commit/74fe8e5e03bb67bb5ff86c0e848efdd63d76627c) Thanks [@mnxmnz](https://github.com/mnxmnz)! - fix: run outside a git repository when git prints translated messages, report a leftover `@react-simplikit/mobile` in `package.json` even when another field was already reported, and stop `v0-to-v1` from adding a second `useEffect` to a file that takes it from another package

## 1.1.0

### Minor Changes

- [#669](https://github.com/toss/react-simplikit/pull/669) [`a2e4776`](https://github.com/toss/react-simplikit/commit/a2e47768d06232bf0873d5feae808f6553905cf7) Thanks [@mnxmnz](https://github.com/mnxmnz)! - feat(v0-to-v1): add `--from <version>` to keep running `useInterval`, `useIntersectionObserver` and `useVisibilityEvent` callbacks when older versions did, and keep storing the `useStorageState` values v1 rejects

- [#669](https://github.com/toss/react-simplikit/pull/669) [`a2e4776`](https://github.com/toss/react-simplikit/commit/a2e47768d06232bf0873d5feae808f6553905cf7) Thanks [@mnxmnz](https://github.com/mnxmnz)! - feat(v0-to-v1): migrate wrapped state hooks, imported delays, `edges` variables, `ImpressionArea` spreads and test mocks instead of reporting them

## 1.0.0

### Patch Changes

- [#623](https://github.com/toss/react-simplikit/pull/623) [`3ae45d9`](https://github.com/toss/react-simplikit/commit/3ae45d9a31f4814e39f294317c6241fc7d16c4ee) Thanks [@mnxmnz](https://github.com/mnxmnz)! - Add the `v0-to-v1` transform: `npx @react-simplikit/codemods v0-to-v1 <path>` rewrites `react-simplikit` v0 call sites to the v1 API. It destructures the `[value, actions]` returns of `useBooleanState`, `useStorageState` and `useCounter`, passes the callback and delay of `useInterval` and `useTimeout` as one options object, moves the positional callback, comparer or delay of `useLongPress`, `useIntersectionObserver`, `usePreservedCallback`, `useInputState`, `usePrevious`, `usePreservedReference`, `useOutsideClickEffect`, `useDebouncedValue`, `useThrottledValue` and `useConditionalEffect` into their options object, renames the options that changed (`timeThreshold`, `delay`, `transitionDuration`, `onChange`, `click`, `doubleClick`) and replaces `edges` with `leading` and `trailing`. A call it cannot rewrite safely, such as options passed as a variable whose keys were renamed, is left as is and printed as a `REP` line.

## 1.0.0-rc.1

### Patch Changes

- [#623](https://github.com/toss/react-simplikit/pull/623) [`3ae45d9`](https://github.com/toss/react-simplikit/commit/3ae45d9a31f4814e39f294317c6241fc7d16c4ee) Thanks [@mnxmnz](https://github.com/mnxmnz)! - Add the `v0-to-v1` transform: `npx @react-simplikit/codemods v0-to-v1 <path>` rewrites `react-simplikit` v0 call sites to the v1 API. It destructures the `[value, actions]` returns of `useBooleanState`, `useStorageState` and `useCounter`, passes the callback and delay of `useInterval` and `useTimeout` as one options object, moves the positional callback, comparer or delay of `useLongPress`, `useIntersectionObserver`, `usePreservedCallback`, `useInputState`, `usePrevious`, `usePreservedReference`, `useOutsideClickEffect`, `useDebouncedValue`, `useThrottledValue` and `useConditionalEffect` into their options object, renames the options that changed (`timeThreshold`, `delay`, `transitionDuration`, `onChange`, `click`, `doubleClick`) and replaces `edges` with `leading` and `trailing`. A call it cannot rewrite safely, such as options passed as a variable whose keys were renamed, is left as is and printed as a `REP` line.

## 0.4.3

### Patch Changes

- [#617](https://github.com/toss/react-simplikit/pull/617) [`359d4cb`](https://github.com/toss/react-simplikit/commit/359d4cbe0901e908b1195561950ef30f28a4ecb8) Thanks [@mnxmnz](https://github.com/mnxmnz)! - `react-simplikit-codemod` is now `@react-simplikit/codemods` and runs its transforms through jscodeshift: `npx @react-simplikit/codemods mobile-to-root <path>`. The CLI asks for the transform and the path when they are left out, and takes `--dry`, `--print`, `--force` and `--jscodeshift`. Outside a dry run it stops on uncommitted git changes unless `--force` is passed. `--json`, `--ignore`, `--no-package-json` and `--debug` are gone; manual follow-ups are printed as jscodeshift `REP` lines, and a file that cannot be processed exits `1` as before. `--help` lists the transforms, every run except a dry run prints the next steps, and the package requires Node.js 22 or later. The package version now moves with `react-simplikit`.

## 0.1.2

### Patch Changes

- [#474](https://github.com/toss/react-simplikit/pull/474) [`f131867`](https://github.com/toss/react-simplikit/commit/f131867a020706c2975222dfac5c9c86e8877f49) Thanks [@mnxmnz](https://github.com/mnxmnz)! - `mobile-to-root` now asks semver whether an existing `react-simplikit` range already guarantees the `0.2.0` floor, instead of comparing digits it pulled out of the string. A wildcard such as `*` still admits an older version, so it is raised to `^0.2.0` rather than left in place; a `workspace:`, `file:` or dist-tag spec that semver cannot read is kept and reported. An `--ignore` glob is joined onto the current directory with `path.posix.join`, so `./legacy/**` and `legacy/**` read the same way.

## 0.1.1

### Patch Changes

- [#459](https://github.com/toss/react-simplikit/pull/459) [`61feb24`](https://github.com/toss/react-simplikit/commit/61feb246a452d208bc51ddf0a7e514d25e9a7215) Thanks [@mnxmnz](https://github.com/mnxmnz)! - `mobile-to-root` keeps one binding per line when it folds imports into a `react-simplikit` import that is already written that way, instead of appending them all to the last line. The closing message and the README now say to run your formatter or linter fix on the changed files: import-order rules place `react-simplikit` differently from `@react-simplikit/mobile`, so a sorted import block is usually out of order after the run.

## 0.1.0

### Minor Changes

- [#458](https://github.com/toss/react-simplikit/pull/458) [`c27417b`](https://github.com/toss/react-simplikit/commit/c27417bbdce140a6bb0de33a57866f537f31fb2c) Thanks [@mnxmnz](https://github.com/mnxmnz)! - Add the `react-simplikit-codemod` CLI with the `mobile-to-root` transform. It rewrites `@react-simplikit/mobile` imports to the `react-simplikit` root entry, folds them into an existing `react-simplikit` import when merging cannot change what a name binds, and swaps the dependency in every `package.json` it finds.
