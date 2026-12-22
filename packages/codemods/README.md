# @react-simplikit/codemods

[![npm version](https://img.shields.io/npm/v/@react-simplikit/codemods.svg)](https://www.npmjs.com/package/@react-simplikit/codemods)
[![MIT License](https://img.shields.io/badge/license-MIT-blue.svg)](https://github.com/toss/react-simplikit/blob/main/LICENSE)

Codemods for `react-simplikit`, run with [jscodeshift](https://github.com/facebook/jscodeshift).

## Usage

Requires Node.js 22 or later. Run it from your project's folder:

```shell
npx @react-simplikit/codemods@latest <transform> <path>
```

The command rewrites files in place, so **commit or stash your work first** and review the diff afterwards. Outside a dry run it stops when the git repository holding the path has uncommitted changes anywhere, or when git cannot read its status. Pass `--force` to run anyway. If `<transform>` or `<path>` is missing, the CLI asks for it in a terminal; anywhere else, such as in CI, it exits `1`.

| Option                        | Meaning                                                                                                |
| ----------------------------- | ------------------------------------------------------------------------------------------------------ |
| `-d, --dry`                   | Dry run: report what would change without writing anything                                             |
| `-p, --print`                 | Print the transformed files to stdout                                                                  |
| `-f, --force`                 | Run even when the git working tree has uncommitted changes                                             |
| `--from <version>`            | `v0-to-v1` only: the `react-simplikit` version you upgrade from, such as `0.0.42`                      |
| `-j, --jscodeshift <options>` | Pass options straight to jscodeshift, such as `--jscodeshift="--cpus=2 --ignore-pattern=**/legacy/**"` |
| `-v, --version`               | Print the version                                                                                      |
| `-h, --help`                  | Print the help                                                                                         |

Folders named `node_modules`, `dist`, `build`, `out`, `coverage`, `.next`, `.yarn` or `.git`, and `.pnp.*` files, are skipped anywhere inside the path.

`--help` lists every transform. jscodeshift prints an `ERR` line for each file it could not transform and a `REP` line for each manual follow-up, then a summary. A run that is not a dry run and has no failed file ends with the transform's next steps.

The command exits `1` when a file failed, when the transform or the path does not exist, when the git check fails without `--force`, or when a prompt is cancelled. When some files fail, the rest are still migrated.

## `mobile-to-root`

`@react-simplikit/mobile` was merged into the `react-simplikit` root entry. This transform points every import of the old package at the root entry and merges the bindings into an existing `react-simplikit` import when the file has one. Running it twice is safe.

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

Source files are parsed with Babel (TypeScript and JSX, falling back to Flow for `.js` files) and edited by offset, so formatting, comments and quote style are kept. `package.json` is the exception: it is parsed and written again, which normalizes line endings and drops any hand formatting.

### What it leaves alone

- Markdown, MDX, comments and other prose naming the package
- A source file that names the package outside an import it can rewrite, such as a `moduleNameMapper` entry. It is reported so you can check it by hand
- `resolutions` and `overrides` in `package.json`. They are reported, not edited, because their meaning differs per package manager
- Imports it does not merge into an existing `react-simplikit` import. Their specifier is rewritten in place instead:
  - an import with a comment on its own line, or with a line comment such as `// @ts-expect-error` right above it, which merging would strand. These are **reported**
  - an import inside a `declare module` block, or one that binds a default or a namespace. These are not reported, because merging them by hand fails to compile instead of passing quietly
- A file that imports one name twice, from either package. Babel cannot parse it, so it is reported as an error. Remove the duplicate and run again
- Your lockfile. Reinstall after the run

### After running

```shell
npm install
```

The codemod already wrote the dependency and its version range, so a plain reinstall is enough. `npm install react-simplikit` would replace that range with the latest version.

Then run your formatter or lint fix on the changed files. Import-order rules such as `import/order` or `simple-import-sort` sort `react-simplikit` differently from `@react-simplikit/mobile`, so imports are often out of order after the run.

One import needs a minimum version: the root entry re-exports `SafeAreaInset` only in `react-simplikit@0.2.0` and later. A range is kept only when every version it allows is at or above that version. `^0.1.0`, `>=0.1.0` and `*` are raised to `^0.2.0`, because a lockfile could keep an older version under them. A `workspace:`, `catalog:` or `file:` protocol is kept and reported instead, since only you know what it should point at.

## `v0-to-v1`

`react-simplikit` v1 changes the shape of several hooks: time options end in `Ms`; several hooks take a callback, comparer or delay in an options object instead of as a positional argument; and the state hooks return `[value, actions]`. This transform rewrites those call sites.

```shell
npx @react-simplikit/codemods@latest v0-to-v1 .
```

Run `mobile-to-root` first if the project still imports `@react-simplikit/mobile`.

When you upgrade from a version before 0.4.1, pass it with `--from`, as in `--from 0.0.42`. Those versions ran some callbacks more often than v1, and the transform keeps those runs only for the version you name. Without `--from` it migrates from the behavior of 0.4.1 and later.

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
| `useIntersectionObserver`                | `useIntersectionObserver(onIntersect)`                    | `useIntersectionObserver({ onIntersect })`                     |
| `usePreservedCallback`                   | `usePreservedCallback(submit)`                            | `usePreservedCallback({ callback: submit })`                   |
| `useInputState`                          | `useInputState('', trim)`                                 | `useInputState('', { transformValue: trim })`                  |
| `usePrevious`, `usePreservedReference`   | `usePrevious(user, isSameUser)`                           | `usePrevious(user, { equalityFn: isSameUser })`                |
| `useOutsideClickEffect`                  | `useOutsideClickEffect(element, close)`                   | `useOutsideClickEffect(element, { onOutsideClick: close })`    |
| `useDebouncedValue`, `useThrottledValue` | `useDebouncedValue(query, 300, { leading })`              | `useDebouncedValue(query, { debounceMs: 300, leading })`       |
| `useConditionalEffect`                   | `useConditionalEffect(effect, deps, isChanged)`           | `useConditionalEffect(effect, deps, { condition: isChanged })` |
| `useAvoidKeyboard`                       | `{ transitionDuration }`                                  | `{ transitionDurationMs }`                                     |

It also:

- spreads v0 options passed in a variable into the new object for `useIntersectionObserver`, `useDebouncedValue` and `useThrottledValue`, as in `useIntersectionObserver({ onIntersect, ...options })`
- turns the value type of `useDebouncedCallback<string>` and `useThrottledCallback<string>` into the function type v1 expects, as in `useDebouncedCallback<(value: string) => void>`, in a call that passes `onChange`
- follows named, aliased and namespace imports and `require('react-simplikit')`, and skips a local name that shadows the import
- keeps the v0 interface of your own wrappers, so the files using them need no change: a custom hook that returns `useBooleanState()` or `useStorageState()` directly still returns the v0 tuple, and a component that spreads `<ImpressionArea>` props into it still accepts `timeThreshold`
- moves `vi.mock` and `jest.mock` factories to the v1 shape for `usePreservedCallback`, `useBooleanState` and `useStorageState`
- renames `timeThreshold` in `React.createElement(ImpressionArea, { … })` and on a `styled(ImpressionArea)` component used only in its own file
- turns an `edges` variable into `leading: edges?.includes('leading') ?? true` and the same for `trailing`
- treats an imported `useInterval` delay as a number in TypeScript files, where the type checker rejects it if it is an options object
- narrows a DOM `Event` parameter of a `useThrottle` or `useDebounce` callback to the members it reads, as in `Pick<Event, 'target'>`, when a JSX handler calls it. v0 accepted a React event there and v1 does not
- destructures the return value of a state hook even when the hook is called with spread arguments
- with `--from` a version before 0.0.51, passes the `enabled` value of `useInterval` to `immediate` too, as in `immediate: enabled !== false`. Those versions ran the immediate call each time `enabled` turned on, and v1 runs it only the first time
- with `--from` a version before 0.3.0, adds `.bind(null)` to `useIntersectionObserver` when its options object is created during render. Those versions observed the element again on every render there, which infinite scroll on a short list relies on, and v1 compares the options by value. With React Compiler, options spread from another object, as in `{ ...options }`, are not observed again when only the identity of that object changes
- with `--from` a version before 0.4.1, moves the immediate call of `useVisibilityEvent(callback, { immediate: true })` into a `useEffect`. Those versions ran it each time the callback changed, and v1 runs it once
- leaves those `useIntersectionObserver` and `useVisibilityEvent` calls as they are when the extra runs changed nothing: the options or the callback stay the same between renders, or the callback only sets a `useState` value that no other code sets
- passes `serializer: JSON.stringify, deserializer: JSON.parse` to `useStorageState<T>` when `T` holds a type that is not plain JSON, such as `Date`, `unknown` or a function, or one declared outside the file. v0 stored those values, and v1 throws without both functions
- edits by offset like `mobile-to-root`, so the rest of the file keeps its formatting

Run it on v0 code. Running it again on its own output changes nothing, but it can mistake code you already moved to v1 by hand for v0: an options object passed in a variable to `useTimeout` or another hook that now takes its callback, comparer or delay as an option, or a `[value, actions]` pair whose `actions` is only passed along, is rewritten as if it were the v0 callback or setter.

### What it skips without a report

- `simplikit['useTimeout']` and `simplikit?.useTimeout`
- The namespace passed along whole, as in `const { useTimeout } = simplikit`
- A `require` in any form other than `const simplikit = require('react-simplikit')` or `const { useTimeout, useInterval: tick } = require('react-simplikit')`, such as one wrapped in a type assertion, assigned after its declaration or destructured with a default value
- A CommonJS export of the namespace, such as `module.exports = simplikit`

### What it reports instead of changing

Each of these prints a `REP` line with the file and line:

- Options it cannot see into: a variable, a spread, or a computed key. With a variable, a value type argument such as `useDebouncedCallback<string>(options)` is reported too
- Arguments passed as a spread or a comma expression to a hook whose arguments change, such as `useTimeout(...args)` or `useTimeout((init(), close))`
- A `useInterval` delay that may be a number or an options object, such as a name declared with `let`, or an imported constant in a JavaScript file
- A comment or parentheses between the arguments it moves into an options object, or a `useInterval` options object wrapped in parentheses or a type assertion
- A destructuring or an `edges` value that holds a comment, which a rewrite would drop
- A state hook whose return value is not destructured in place: returned from a custom hook that declares a return type or already uses the names `value`, `setValue` or `refresh`, kept in one variable, typed, destructured with a default or an array rest element, a `useCounter` rest element without `count`, or a `useCounter` destructuring that reads `count` twice
- An `edges` value that is neither a variable nor an array of `'leading'` and `'trailing'`, and spread props on `<ImpressionArea>` when the file does not show whether they hold a `timeThreshold`, or when more than one of them may
- A `vi.mock` or `jest.mock` factory it cannot read, one that declares a return type, or with `--from` an older version one whose `useIntersectionObserver` does not return a function, `jest.setMock` and the other calls that swap `react-simplikit` for a mock, and `spyOn` of a changed API, since mocked return values keep the v0 shape
- A changed API used as a value instead of called or rendered, such as `const alias = useTimeout`, `[close].map(useTimeout)`, an exported `styled(ImpressionArea)` or `module.exports = { useTimeout }`, since what calls or renders it through that value is not migrated
- A `subscribeKeyboardHeight` call that does not set `immediate` in an object literal, since v1 calls back right after subscribing
- With `--from` an older version, a `useInterval` whose `immediate` or `enabled` option calls a hook, a `useIntersectionObserver` whose options may be a new object on every render, such as a parameter, and an immediate `useVisibilityEvent` that is not a statement of its own, holds a comment or takes its options in a variable, since v1 runs their callback less often
- A re-export of a changed API, including `export default` or `export =` of an imported name, the namespace or a namespace member and `export * from 'react-simplikit'`, since files importing it from there are not migrated, and `import simplikit = require('react-simplikit')` and `import('react-simplikit')`, which it does not follow
- A file that still imports or re-exports `@react-simplikit/mobile`

Deprecated names still work in v1, so they are not renamed: `useCallbackOncePerRender`, `useVisibilityEvent`, `useDebounce` and `useThrottle`. The `edges` option of `useThrottle` is still migrated.

### After running

Act on every `REP` line, upgrade `react-simplikit` to `^1`, then run your formatter and your type checker. In a TypeScript project the type checker flags most calls left in their v0 shape, but not v0 keys inside a spread, a `timeThreshold` in an object typed `ComponentProps<typeof ImpressionArea>`, or mocks.

Some changes keep the same code but behave differently in v1, so no codemod can make them. Check them by hand with the [migration guide](https://react-simplikit.slash.page/migrating-to-v1).
