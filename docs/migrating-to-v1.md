---
description: Upgrade from react-simplikit v0 to v1
---

# Migrating to v1

v1 makes the hook interfaces predictable. Most of the changes are mechanical, so a codemod rewrites them for you.

## 1. Run the codemod

The codemod needs Node.js 22 or later, and it stops when `git status` shows any change, untracked files included, so commit your work or run `git stash -u` first. If the project still imports `@react-simplikit/mobile`, run `npx @react-simplikit/codemods@latest mobile-to-root .`, follow the steps it prints, and commit the result.

Now run `v0-to-v1` from your project root:

```sh
npx @react-simplikit/codemods@latest v0-to-v1 .
```

If you upgrade from a version before 0.4.1, pass that version, as in `--from 0.0.42`. Those versions ran some callbacks more often, and the codemod keeps those runs only when it knows the version.

Add `--dry --print` to see the changes without writing files. The codemod only touches calls imported from `react-simplikit`.

Code the codemod cannot rewrite safely, such as options passed as a variable whose keys were renamed, is left as is and printed on a `REP` line with its file and line. Fix those by hand. A few forms, such as a hook destructured from a namespace import, as in `const { useTimeout } = simplikit`, are skipped without a report, and the [codemod README](https://github.com/toss/react-simplikit/tree/main/packages/codemods#v0-to-v1) lists them. Run the codemod once on v0 code, because it can rewrite code you already moved to v1 by hand.

Next, upgrade. v1 requires React 18 or 19:

```sh
npm install react-simplikit@1
```

Then run your formatter, your type checker and your tests. In TypeScript, the type checker flags most calls left in their v0 shape.

## 2. What the codemod rewrites

The codemod rewrites the v0 code in the table below to the v1 code.

| Change                                                                                       | v0                                                                       | v1                                                                                     |
| -------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ | -------------------------------------------------------------------------------------- |
| `useBooleanState` returns `[value, actions]`                                                 | `const [open, setTrue, setFalse, toggle] = useBooleanState()`            | `const [open, { setTrue, setFalse, toggle }] = useBooleanState()`                      |
| `useStorageState` returns `[value, actions]`                                                 | `const [token, setToken, refresh] = useStorageState('token')`            | `const [token, { setValue: setToken, refresh }] = useStorageState('token')`            |
| `useCounter` returns `[value, actions]`                                                      | `const { count, increment } = useCounter(0)`                             | `const [count, { increment }] = useCounter(0)`                                         |
| `useInterval` takes one options object                                                       | `useInterval(poll, 1000)`                                                | `useInterval({ onTick: poll, delayMs: 1000 })`                                         |
|                                                                                              | `useInterval(poll, { delay: 1000, immediate: true })`                    | `useInterval({ onTick: poll, delayMs: 1000, immediate: true })`                        |
| `useTimeout` takes one options object                                                        | `useTimeout(close, 3000)`                                                | `useTimeout({ onTimeout: close, delayMs: 3000 })`                                      |
| `useLongPress`, `useIntersectionObserver` and `usePreservedCallback` take one options object | `useLongPress(open, { delay: 500 })`                                     | `useLongPress({ onLongPress: open, delayMs: 500 })`                                    |
|                                                                                              | `useIntersectionObserver(onIntersect)`                                   | `useIntersectionObserver({ onIntersect })`                                             |
|                                                                                              | `usePreservedCallback(submit)`                                           | `usePreservedCallback({ callback: submit })`                                           |
| Arguments after a value, or after a callback and its deps, move into an options object       | `useInputState('', trim)`                                                | `useInputState('', { transformValue: trim })`                                          |
|                                                                                              | `usePrevious(user, isSameUser)`                                          | `usePrevious(user, { equalityFn: isSameUser })`                                        |
|                                                                                              | `usePreservedReference(filters, isSame)`                                 | `usePreservedReference(filters, { equalityFn: isSame })`                               |
|                                                                                              | `useOutsideClickEffect(element, close)`                                  | `useOutsideClickEffect(element, { onOutsideClick: close })`                            |
|                                                                                              | `useDebouncedValue(query, 300)`                                          | `useDebouncedValue(query, { debounceMs: 300 })`                                        |
|                                                                                              | `useThrottledValue(scrollY, 100)`                                        | `useThrottledValue(scrollY, { throttleMs: 100 })`                                      |
|                                                                                              | `useConditionalEffect(effect, deps, isChanged)`                          | `useConditionalEffect(effect, deps, { condition: isChanged })`                         |
| Time options end in `Ms`                                                                     | `useDebouncedCallback({ onChange: search, timeThreshold: 300 })`         | `useDebouncedCallback({ callback: search, debounceMs: 300 })`                          |
|                                                                                              | `useImpressionRef({ onImpressionStart, timeThreshold: 1000 })`           | `useImpressionRef({ onImpressionStart, timeThresholdMs: 1000 })`                       |
|                                                                                              | `<ImpressionArea timeThreshold={1000}>`                                  | `<ImpressionArea timeThresholdMs={1000}>`                                              |
|                                                                                              | `useAvoidKeyboard({ transitionDuration: 300 })`                          | `useAvoidKeyboard({ transitionDurationMs: 300 })`                                      |
| `useDebouncedCallback` and `useThrottledCallback` take `callback` instead of `onChange`      | `useThrottledCallback({ onChange: save, timeThreshold: 500 })`           | `useThrottledCallback({ callback: save, throttleMs: 500 })`                            |
| `useDebouncedCallback` and `useThrottledCallback` take the type of the function they wrap    | `useDebouncedCallback<string>({ onChange: search, timeThreshold: 300 })` | `useDebouncedCallback<(value: string) => void>({ callback: search, debounceMs: 300 })` |
| `edges` becomes `leading` and `trailing` in the throttle hooks                               | `useThrottle(fn, 100, { edges: ['leading'] })`                           | `useThrottle(fn, 100, { leading: true, trailing: false })`                             |
| `useDoubleClick` options are renamed                                                         | `useDoubleClick({ click: select, doubleClick: open, delay: 300 })`       | `useDoubleClick({ onClick: select, onDoubleClick: open, delayMs: 300 })`               |

Older v0 versions ran some callbacks again on later renders, and v1 does not. When `--from` names one of those versions, the codemod adds code that keeps the v0 behavior where it can matter. If you do not need the extra runs, go back to the plain v1 call.

| Call                                                                   | v0 versions   | v0 ran the callback                              | v1 runs it                                     | The codemod                                          |
| ---------------------------------------------------------------------- | ------------- | ------------------------------------------------ | ---------------------------------------------- | ---------------------------------------------------- |
| `useInterval` with `immediate` and `enabled`                           | before 0.0.51 | each time `enabled` turned on                    | the first time `enabled` turns on              | passes the `enabled` value to `immediate` too        |
| `useIntersectionObserver` with an options object created during render | before 0.3.0  | after every render while the element was visible | when the visibility or an option value changes | returns a new ref on every render with `.bind(null)` |
| `useVisibilityEvent` with `immediate`                                  | before 0.4.1  | each time the callback changed                   | once on mount                                  | moves the immediate call into a `useEffect`          |

A call is left as is when the extra runs changed nothing, such as a callback that never changes or one that only sets its own state. A call the codemod cannot rewrite this way is printed on a `REP` line.

## 3. What to check by hand

These changes keep the same code but behave differently, so no codemod can make them for you.

### Browser hooks start from a fixed value

`useScrollDirection`, `useVisualViewport`, `useNetworkStatus`, `usePageVisibility` and `useSafeAreaInset` return the same value on the first client render as on the server, and the browser value arrives after mount. Code that read the browser value on the first render now sees the value below.

| Hook                 | First render                                      |
| -------------------- | ------------------------------------------------- |
| `useScrollDirection` | `position: 0`                                     |
| `useVisualViewport`  | `viewport: null`                                  |
| `useNetworkStatus`   | `{}`                                              |
| `usePageVisibility`  | `{ isVisible: true, visibilityState: 'visible' }` |
| `useSafeAreaInset`   | `{ top: 0, bottom: 0, left: 0, right: 0 }`        |

### `useStorageState` checks JSON values

Without `serializer` and `deserializer`, setting a value that JSON cannot hold, such as a `Date`, `Map`, `NaN` or an object holding a function, now throws with its path. `defaultValue` is checked the same way on mount, even when storage already holds a value. Store those values with both `serializer` and `deserializer`: the two must be passed together, and a lone one is a type error and is ignored at runtime. The state is now typed `T` instead of `Serializable<T>`, so with `defaultValue: null`, `useStorageState<string | null>` is typed `string | null` where it was `string`. `refresh` now deserializes the stored value again even when the stored string has not changed.

In TypeScript, the codemod passes `JSON.stringify` and `JSON.parse`, which is what v0 used, when the type argument holds a type such as `Date` or a type declared in another file. Check a call without a type argument, and a number that can be `NaN`, by hand.

### `subscribeKeyboardHeight` calls back immediately

The callback now runs once right after subscribing. Pass `immediate: false` to keep the v0 behavior. The codemod prints a `REP` line for each call that does not set `immediate`; leave the call as it is if you want the new behavior.

### `useDebouncedCallback` and `useThrottledCallback` run repeated values

They no longer skip a call that repeats the value they forwarded last. A state setter such as `setQuery` ends in the same state, but a function with side effects, such as sending a log or a request, now runs again for the same value. If you relied on the skip, compare the value inside that function.

### `usePrevious` compares with `Object.is`

The default comparison of `usePrevious` is now `Object.is` instead of `===`. Rendering `NaN` again no longer overwrites the previous value, and a change between `0` and `-0` now counts as a change.

### `useGeolocation` restarts a manual watch when options change

A watch started with `startTracking()` now restarts when `enableHighAccuracy`, `maximumAge` or `timeout` changes, as `mountBehavior: 'watch'` already did.

### `useImpressionRef` and `ImpressionArea` report a new start after effects run again

When effects are cleaned up and run again while state is kept, as inside `<Activity mode="hidden">`, an end reported during cleanup is now followed by a new `onImpressionStart` once the element is seen again.

## Deprecated names

These still work in v1 and only show a deprecation notice in your editor. Their arguments are unchanged, except the `edges` option of `useThrottle`, which the codemod rewrites for you. Replace them when convenient.

| Deprecated                 | Use instead                                                          |
| -------------------------- | -------------------------------------------------------------------- |
| `useCallbackOncePerRender` | `useCallbackOnce`                                                    |
| `useVisibilityEvent`       | `usePageVisibilityEffect`                                            |
| `useDebounce`              | `useDebouncedCallback`<br>`useDebouncedState`<br>`useDebouncedValue` |
| `useThrottle`              | `useThrottledCallback`<br>`useThrottledState`<br>`useThrottledValue` |

`usePageVisibilityEffect`, `useDebouncedCallback` and `useThrottledCallback` take the callback in an options object. For example, `useVisibilityEvent(callback, { immediate: true })` becomes `usePageVisibilityEffect({ onChange: callback, immediate: true })` and `useDebounce(search, 300)` becomes `useDebouncedCallback({ callback: search, debounceMs: 300 })`.

The full list of changes is in the [v1.0.0 roadmap](https://github.com/toss/react-simplikit/issues/533) and the [changelog](https://github.com/toss/react-simplikit/blob/main/packages/react-simplikit/CHANGELOG.md).
