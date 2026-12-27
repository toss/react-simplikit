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

Without `--from`, the codemod reads the installed `react-simplikit` version and keeps running your callbacks when that version did. Pass the version you upgrade from yourself, as in `--from 0.0.42`, in these cases:

- You ran `mobile-to-root`. It can raise `react-simplikit` to `^0.2.0`, so pass the version you used before that run.
- The codemod stops because it finds no installed version or finds v1. In a Yarn PnP project, `npx` cannot find the installed version.

If it stops because it finds more than one version, run it on each workspace separately.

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

Versions before 0.4.1 run the callbacks below more often than v1. The codemod adds code that keeps the timing of the version you upgrade from. Pass `--from 0.4.1` if you do not need to keep the v0 timing.

| Callback                                                               | v0 versions   | When v0 runs it                                 | When v1 runs it                                |
| ---------------------------------------------------------------------- | ------------- | ----------------------------------------------- | ---------------------------------------------- |
| The `immediate` run of `useInterval` with `enabled`                    | before 0.0.51 | each time `enabled` turns on                    | only the first time `enabled` turns on         |
| `useIntersectionObserver` with an options object created during render | before 0.3.0  | after every render while the element is visible | when the visibility or an option value changes |
| The `immediate` run of `useVisibilityEvent`                            | before 0.4.1  | each time the callback changes                  | once on mount                                  |

A `useIntersectionObserver` or `useVisibilityEvent` call gets no extra code when running the callback again changes nothing. A call the codemod cannot add the code to is printed on a `REP` line.

## 3. What to check by hand

These changes keep the same code but behave differently, so no codemod can make them for you. Where a change names a v0 version, it applies only if you upgrade from an earlier one.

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

Without `serializer` and `deserializer`, setting a value that JSON cannot hold, such as a `Date`, `Map`, `NaN` or an object holding a function, now throws with its path. `defaultValue` is checked the same way on mount, even when storage already holds a value. Store those values with both `serializer` and `deserializer`: the two must be passed together, and a lone one is a type error and is ignored at runtime. The state is now typed `T` instead of `Serializable<T>`, so with `defaultValue: null`, `useStorageState<string | null>` is typed `string | null` where it was `string`. `refresh` now deserializes the stored value again even when the stored string has not changed. Before 0.4.2, it also wrote the current value back to storage, which saved `defaultValue` under a key that had no stored value. It now only reads.

When the type argument holds a type JSON cannot hold, such as `Date`, or a type declared in another file, the codemod keeps the v0 behavior by passing `JSON.stringify` and `JSON.parse` as `serializer` and `deserializer`. Check calls without a type argument, and calls that can store `NaN`, by hand.

### `subscribeKeyboardHeight` calls back immediately

The callback now runs once right after subscribing. Pass `immediate: false` to keep the v0 behavior. The codemod prints a `REP` line for each call that does not set `immediate`; leave the call as it is if you want the new behavior.

### `useDebouncedCallback` and `useThrottledCallback` run repeated values

They no longer skip a call that repeats the value they forwarded last. A state setter such as `setQuery` ends in the same state, but a function with side effects, such as sending a log or a request, now runs again for the same value. If you relied on the skip, compare the value inside that function.

### Throttle and debounce hooks share one timer across calls

Before 0.3.0, these hooks ran the callback at different times than they do in v1 when calls kept coming.

| Hook                                                          | Before 0.3.0                         | v1                                                |
| ------------------------------------------------------------- | ------------------------------------ | ------------------------------------------------- |
| `useThrottle` and `useThrottledCallback` with only `trailing` | once, after the calls stop           | once per `throttleMs` while the calls continue    |
| `useThrottledCallback` with `leading`                         | on every call with a different value | at most once per `throttleMs`                     |
| `useDebouncedCallback` with `leading`                         | on every call with a different value | on the first call, then once after the calls stop |

`useDebouncedCallback` and `useThrottledCallback` now also cancel a waiting call when `debounceMs`, `throttleMs`, `leading` or `trailing` changes.

### `useOutsideClickEffect` ignores the click that renders the element

Before 0.4.2, the click that opened a popup could also run the callback and close the popup at once. Clicks are now ignored until a `setTimeout` of 0 has run after the element appears, so a test must wait for that timer before it clicks outside.

A click on an element inside that removes itself, such as a delete button, no longer counts as an outside click either.

### `useControlledState` calls `onChange` after the update

Before 0.3.1, without `value`, `onChange` ran inside every setter call. It now runs once after the state updates, with the final value. It does not run when that value is unchanged or when the component unmounts in the same update. Without `value`, function updates in the same event now also add up, so calling `setCount(count => count + 1)` twice adds 2 instead of 1.

### `useMap` and `useSet` skip updates that change nothing

Setting the value a key already holds, adding a value the set already has and removing a missing one no longer re-render. If you mutate a stored object and set it again, pass a new object instead. Before 0.4.2, `reset` returned to the first initial value. It now uses the latest one.

### `usePrevious` compares with `Object.is`

The default comparison of `usePrevious` is now `Object.is` instead of `===`. Rendering `NaN` again no longer overwrites the previous value, and a change between `0` and `-0` now counts as a change.

### `useGeolocation` restarts a manual watch when options change

A watch started with `startTracking()` now restarts when `enableHighAccuracy`, `maximumAge` or `timeout` changes, as `mountBehavior: 'watch'` already did.

### `useImpressionRef` and `ImpressionArea` delay the end of a short impression

Before 0.3.0, an element that left the view within `timeThresholdMs` of appearing reported `onImpressionEnd` right away. The end is now reported `timeThresholdMs` after the element leaves. An element that returns before then reports neither the end nor a new start, so impression logs can hold fewer events.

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
