# @react-simplikit/codemods

[![npm version](https://img.shields.io/npm/v/@react-simplikit/codemods.svg)](https://www.npmjs.com/package/@react-simplikit/codemods)
[![MIT License](https://img.shields.io/badge/license-MIT-blue.svg)](https://github.com/toss/react-simplikit/blob/main/LICENSE)

Codemods for `react-simplikit`, run with [jscodeshift](https://github.com/facebook/jscodeshift).

## Usage

Requires Node.js 22 or later. In your terminal, navigate into your project's folder, then run:

```shell
npx @react-simplikit/codemods@latest <transform> <path>
```

Leave out `<transform>` or `<path>` and the CLI asks for it in a terminal; anywhere else, such as CI, it exits `1`. The command rewrites files in place, so **commit or stash your work first**, then review the diff. Outside a dry run it stops when the git repository holding the path has uncommitted changes anywhere, or when git cannot read its status; `--force` runs anyway.

| Option                        | Meaning                                                                                                |
| ----------------------------- | ------------------------------------------------------------------------------------------------------ |
| `-d, --dry`                   | Dry run: report what would change without writing anything                                             |
| `-p, --print`                 | Print the transformed files to stdout                                                                  |
| `-f, --force`                 | Run even when the git working tree has uncommitted changes                                             |
| `-j, --jscodeshift <options>` | Pass options straight to jscodeshift, such as `--jscodeshift="--cpus=2 --ignore-pattern=**/legacy/**"` |
| `-v, --version`               | Print the version                                                                                      |
| `-h, --help`                  | Print the help                                                                                         |

Folders named `node_modules`, `dist`, `build`, `out`, `coverage`, `.next`, `.yarn` or `.git`, and `.pnp.*` files, are skipped wherever they sit inside the path.

`--help` lists every transform. jscodeshift prints one line per file it could not transform (`ERR`) and one per manual follow-up (`REP`), then a summary. Every run except a dry run ends with the transform's next steps. The command exits `1` when any file failed, on an unknown transform or a path that does not exist, on uncommitted changes or an unreadable git status without `--force`, or when a prompt is cancelled. Every other file is still migrated. Running `mobile-to-root` twice is safe; run `v0-to-v1` once, on v0 code, for the reason given under its section.

## `mobile-to-root`

`@react-simplikit/mobile` was absorbed into the `react-simplikit` root entry. This transform rewrites every import of the old package to the root entry, and folds the bindings into an existing `react-simplikit` import when the file already has one.

```shell
npx @react-simplikit/codemods@latest mobile-to-root .
```

### What it changes

- `import`, `import type`, `import * as ns`, and side-effect imports
- `export ... from` and `export * from`
- `require('@react-simplikit/mobile')`, `require.resolve`, `import m = require(...)`, and `await import('@react-simplikit/mobile')`
- `import('@react-simplikit/mobile').SafeAreaInset` in type position
- `vi.mock` / `vi.importActual` / `jest.mock` / `jest.requireActual` module arguments
- `dependencies`, `devDependencies`, `peerDependencies` and `optionalDependencies` in every `package.json` it finds

Source files are parsed with Babel — TypeScript and JSX, with Flow as a fallback for `.js` files — and edited by offset, so formatting, comments and quote style survive untouched. `package.json` is the exception: it is reparsed and reserialized, which normalizes line endings and collapses any hand formatting.

### What it leaves alone

- Markdown, MDX, comments, and any other prose naming the package
- A source file that names the package where no import could be rewritten — a `moduleNameMapper` entry, say. It is reported so you can check it by hand
- `resolutions` and `overrides` in `package.json` — reported, not edited, because their meaning differs per package manager
- Imports it will not fold into an existing `react-simplikit` import — the specifier is rewritten in place instead:
  - a comment sits on the import's own line, or a line comment such as `// @ts-expect-error` sits right above it, where merging would strand it — **reported**
  - the import sits inside a `declare module` block, or binds a default or namespace — not reported, because merging it by hand fails to compile rather than passing quietly
- A file that imports one name twice, from either package. Babel refuses to parse it, so it is reported as an error. Remove the duplicate and run again
- Your lockfile. Reinstall after the run

### After running

```shell
npm install
```

The codemod already wrote the dependency and its version range, so a bare reinstall is enough — `npm install react-simplikit` would overwrite that range with whatever is newest.

Then run your formatter or linter fix on the changed files. The specifier moved from `@react-simplikit/mobile` to `react-simplikit`, and import-order rules such as `import/order` or `simple-import-sort` place the two differently, so an import that was sorted before the run is usually out of order after it.

One import needs a version floor: `SafeAreaInset` is only re-exported from the root entry in `react-simplikit@0.2.0` and later. An existing range is kept only when every version it admits sits on or above that floor; `^0.1.0`, `>=0.1.0` and `*` are raised to `^0.2.0`, because a lockfile could keep an older version under them. A `workspace:`, `catalog:` or `file:` protocol is kept as-is and reported instead, since only you know what it should point at.

## `v0-to-v1`

`react-simplikit` v1 changes the shape of several hooks: time options end in `Ms`, the timer hooks and several others take a callback, comparer or delay in an options object instead of as a positional argument, and the state hooks return `[value, actions]`. This transform rewrites those call sites.

```shell
npx @react-simplikit/codemods@latest v0-to-v1 .
```

Run `mobile-to-root` first if the project still imports `@react-simplikit/mobile`.

### What it changes

| API                                      | v0                                                        | v1                                                             |
| ---------------------------------------- | --------------------------------------------------------- | -------------------------------------------------------------- |
| `useBooleanState`                        | `const [open, setTrue, setFalse, toggle] = ...`           | `const [open, { setTrue, setFalse, toggle }] = ...`            |
| `useStorageState`                        | `const [token, setToken, refresh] = ...`                  | `const [token, { setValue: setToken, refresh }] = ...`         |
| `useCounter`                             | `const { count, increment } = ...`                        | `const [count, { increment }] = ...`                           |
| `useInterval`                            | `useInterval(poll, 1000)`, `useInterval(poll, { delay })` | `useInterval({ onTick: poll, delayMs: 1000 })`                 |
| `useTimeout`                             | `useTimeout(close, 3000)`                                 | `useTimeout({ onTimeout: close, delayMs: 3000 })`              |
| `useDebouncedCallback`                   | `{ onChange, timeThreshold }`                             | `{ callback, debounceMs }`                                     |
| `useThrottledCallback`                   | `{ onChange, timeThreshold, edges }`                      | `{ callback, throttleMs, leading, trailing }`                  |
| `useThrottle`                            | `useThrottle(fn, 100, { edges: ['leading'] })`            | `useThrottle(fn, 100, { leading: true, trailing: false })`     |
| `useDoubleClick`                         | `{ click, doubleClick, delay }`                           | `{ onClick, onDoubleClick, delayMs }`                          |
| `useImpressionRef`, `<ImpressionArea>`   | `timeThreshold`                                           | `timeThresholdMs`                                              |
| `useLongPress`                           | `useLongPress(open, { delay: 800 })`                      | `useLongPress({ onLongPress: open, delayMs: 800 })`            |
| `useIntersectionObserver`                | `useIntersectionObserver(onIntersect, { threshold })`     | `useIntersectionObserver({ onIntersect, threshold })`          |
| `usePreservedCallback`                   | `usePreservedCallback(submit)`                            | `usePreservedCallback({ callback: submit })`                   |
| `useInputState`                          | `useInputState('', trim)`                                 | `useInputState('', { transformValue: trim })`                  |
| `usePrevious`, `usePreservedReference`   | `usePrevious(user, isSameUser)`                           | `usePrevious(user, { equalityFn: isSameUser })`                |
| `useOutsideClickEffect`                  | `useOutsideClickEffect(element, close)`                   | `useOutsideClickEffect(element, { onOutsideClick: close })`    |
| `useDebouncedValue`, `useThrottledValue` | `useDebouncedValue(query, 300, { leading })`              | `useDebouncedValue(query, { debounceMs: 300, leading })`       |
| `useConditionalEffect`                   | `useConditionalEffect(effect, deps, isChanged)`           | `useConditionalEffect(effect, deps, { condition: isChanged })` |
| `useAvoidKeyboard`                       | `{ transitionDuration }`                                  | `{ transitionDurationMs }`                                     |

For `useIntersectionObserver`, `useDebouncedValue` and `useThrottledValue`, v0 options passed in a variable are spread into the new object, as in `useIntersectionObserver({ onIntersect, ...options })`. In a call that passes `onChange`, it also turns the value type of `useDebouncedCallback<string>` and `useThrottledCallback<string>` into the function type v1 expects, as in `useDebouncedCallback<(value: string) => void>`. It follows named, aliased and namespace imports and `require('react-simplikit')`, and skips a local name that shadows the import. A state hook called with spread arguments still has its return value destructured. Like `mobile-to-root`, it edits by offset, so the rest of the file keeps its formatting.

Run it on v0 code. Running it again on its own output changes nothing, but code you already moved to v1 by hand can be read as v0: an options object passed in a variable to `useTimeout` or another hook that now takes its callback, comparer or delay as an option, or a `[value, actions]` pair whose `actions` is only passed along, is rewritten as if it were the v0 callback or setter. These are skipped without a report: `simplikit['useTimeout']`, `simplikit?.useTimeout`, the namespace passed along whole, as in `const { useTimeout } = simplikit`, a `require` in any form other than `const simplikit = require('react-simplikit')` or `const { useTimeout, useInterval: tick } = require('react-simplikit')`, such as one wrapped in a type assertion, assigned after its declaration or destructured with a default value, and a CommonJS export of the namespace such as `module.exports = simplikit`.

### What it reports instead of changing

Each of these prints a `REP` line with the file and line:

- Options it cannot see into: a variable, a spread, or a computed key. With a variable, a value type argument such as `useDebouncedCallback<string>(options)` is reported too
- Arguments passed as a spread or a comma expression to a hook whose arguments change, such as `useTimeout(...args)` or `useTimeout((init(), close))`
- A `useInterval` delay that may be a number or an options object, such as an imported constant or a name declared with `let`
- A comment or parentheses between the arguments it moves into an options object, or a `useInterval` options object wrapped in parentheses or a type assertion
- A destructuring or an `edges` value that holds a comment, which a rewrite would drop
- A state hook whose return value is not destructured in place: returned from a custom hook, kept in one variable, typed, destructured with a default or an array rest element, a `useCounter` rest element without `count`, or a `useCounter` destructuring that reads `count` twice
- An `edges` value that is not an array of `'leading'` and `'trailing'`, and spread props on `<ImpressionArea>`
- `vi.mock`, `jest.mock`, `jest.setMock` and the other calls that swap `react-simplikit` for a mock, and `spyOn` of a changed API, since mocked return values keep the v0 shape
- A changed API used as a value instead of called or rendered, such as `const alias = useTimeout`, `[close].map(useTimeout)`, `styled(ImpressionArea)`, `React.createElement(ImpressionArea, …)` or `module.exports = { useTimeout }`, since what calls or renders it through that value is not migrated
- A `subscribeKeyboardHeight` call that does not set `immediate` in an object literal, since v1 calls back right after subscribing
- A re-export of a changed API, including `export default` of an imported name and `export * from 'react-simplikit'`, since files importing it from there are not migrated, and `import simplikit = require('react-simplikit')` and `import('react-simplikit')`, which it does not follow
- A file that still imports or re-exports `@react-simplikit/mobile`

Deprecated names still work in v1, so they are not renamed: `useCallbackOncePerRender`, `useVisibilityEvent`, `useDebounce` and `useThrottle`. The `edges` option of `useThrottle` is still migrated.

### What to check by hand

These keep the same code but behave differently in v1:

- `useScrollDirection`, `useVisualViewport`, `useNetworkStatus`, `usePageVisibility` and `useSafeAreaInset` return a fixed value on the first render and read the browser after mount.
- `useStorageState` throws on a value JSON cannot hold unless `serializer` and `deserializer` are passed, and `refresh` deserializes the stored value again even when the stored string has not changed.
- `subscribeKeyboardHeight` calls back right after subscribing. Each call that does not set `immediate` gets a `REP` line; pass `immediate: false` to keep the v0 behavior.
- `useDebouncedCallback` and `useThrottledCallback` no longer skip a call that repeats the last value.
- `usePrevious` compares with `Object.is` instead of `===` by default.
- `useGeolocation` restarts a watch started with `startTracking()` when `enableHighAccuracy`, `maximumAge` or `timeout` changes.
- `useImpressionRef` and `ImpressionArea` call `onImpressionStart` again when the element is seen after effects were cleaned up and run again, as inside `<Activity mode="hidden">`.

### After running

Act on every `REP` line, upgrade `react-simplikit` to `^1`, then run your formatter and your type checker. In a TypeScript project the type checker flags most calls left in their v0 shape, but not v0 keys inside a spread, mocks, or the behavior changes above.
