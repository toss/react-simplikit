# react-simplikit

## 1.1.2

### Patch Changes

- [#687](https://github.com/toss/react-simplikit/pull/687) [`4e2cc4b`](https://github.com/toss/react-simplikit/commit/4e2cc4bdf364d8888ecaed82ab202026d6e99047) Thanks [@loocnguyn](https://github.com/loocnguyn)! - fix(useDoubleClick): call the latest onClick when the delay ends

  If the component rendered again while a single click was waiting for `delayMs`, the click ran the `onClick` from the earlier render, which could read old state or props.

- [#689](https://github.com/toss/react-simplikit/pull/689) [`7da412a`](https://github.com/toss/react-simplikit/commit/7da412a09d21e25fd35fcac8ba4727c5fa620478) Thanks [@loocnguyn](https://github.com/loocnguyn)! - fix(useGeolocation): keep a stopped watch stopped when a position option changes

  With `mountBehavior: 'watch'`, changing `enableHighAccuracy`, `maximumAge` or `timeout` after `stopTracking()` started tracking the location again.

- [#699](https://github.com/toss/react-simplikit/pull/699) [`29c29af`](https://github.com/toss/react-simplikit/commit/29c29afbf3bafb761491ea9393967243f3545f60) Thanks [@kojesung](https://github.com/kojesung)! - `useList`'s `updateAt` now counts a negative index back from the end, the same as `insertAt` and `removeAt`, so `updateAt(-1, value)` updates the last item instead of adding a `-1` property to the array. When the index is not an integer, or is still below 0 after counting from the end, the list is left unchanged and no re-render happens. An index past the end still assigns there like a plain array does, now stated in the JSDoc.

## 1.1.1

### Patch Changes

- [#676](https://github.com/toss/react-simplikit/pull/676) [`1f20de4`](https://github.com/toss/react-simplikit/commit/1f20de43163616808f7de1ed1bef1629ffca1126) Thanks [@hyesungoh](https://github.com/hyesungoh)! - fix(useOutsideClickEffect): treat a click as inside when it closes one of several containers

  With `[trigger, menu]`, a click on a menu item that closes the menu called `onOutsideClick` even though the item was inside a container.

- [#674](https://github.com/toss/react-simplikit/pull/674) [`ed50f55`](https://github.com/toss/react-simplikit/commit/ed50f55d721d17d5776f8adbf48b5c6f47c75f72) Thanks [@chaeho95](https://github.com/chaeho95)! - fix(useOutsideClickEffect): treat a click as inside when the clicked element removes itself

  A click on an element that its own handler removes, such as the delete button of a tag, called `onOutsideClick` even though the element was inside the container.

## 1.1.0

### Minor Changes

- [#646](https://github.com/toss/react-simplikit/pull/646) [`60fccff`](https://github.com/toss/react-simplikit/commit/60fccff1cd74461e5b34af79b5ad4ecd8478e3ca) Thanks [@JeongHwan-dev](https://github.com/JeongHwan-dev)! - Add `useCopyToClipboard`, which copies text to the clipboard and returns `[isCopied, copy]`.

- [#645](https://github.com/toss/react-simplikit/pull/645) [`2c9c7b1`](https://github.com/toss/react-simplikit/commit/2c9c7b1feb77eb7b9edbfbc3a34e251c6010e186) Thanks [@JeongHwan-dev](https://github.com/JeongHwan-dev)! - Add `useMediaQuery`, which returns whether the document matches a CSS media query.

- [#665](https://github.com/toss/react-simplikit/pull/665) [`22bdd9c`](https://github.com/toss/react-simplikit/commit/22bdd9c35b1f6dc7743304dc528f6c29a56b988b) Thanks [@hyesungoh](https://github.com/hyesungoh)! - Add an `enabled` option to `useBodyScrollLock`, so an overlay that stays mounted can lock and release the `body` as it opens and closes. Its options type is exported as `UseBodyScrollLockOptions`.

- [#660](https://github.com/toss/react-simplikit/pull/660) [`cc3096f`](https://github.com/toss/react-simplikit/commit/cc3096f2a6bdaf1b6268cb70f55396aaa96d231e) Thanks [@KooYS](https://github.com/KooYS)! - feat(useBodyScrollLock, enableBodyScrollLock): add the opt-in `reserveScrollbarGap` option to keep the page from shifting sideways when the scrollbar disappears

- [#658](https://github.com/toss/react-simplikit/pull/658) [`7c97ace`](https://github.com/toss/react-simplikit/commit/7c97ace0f3548e02009892e04e816ee129eeb9db) Thanks [@mnxmnz](https://github.com/mnxmnz)! - `safeLocalStorage` and `safeSessionStorage` are now exported, so `useStorageState` can keep a value in `sessionStorage` with `{ storage: safeSessionStorage }`. The type of that option is exported as `StorageAdapter`.

### Patch Changes

- [#657](https://github.com/toss/react-simplikit/pull/657) [`54ee60c`](https://github.com/toss/react-simplikit/commit/54ee60c04441596166a34d8010c9b5751dd67ec2) Thanks [@JeongHwan-dev](https://github.com/JeongHwan-dev)! - Keep the `body` locked until the last component using `useBodyScrollLock` unmounts: closing a nested dialog no longer unlocks the page behind a modal that is still open. `enableBodyScrollLock` and `disableBodyScrollLock` are unchanged.

- [#668](https://github.com/toss/react-simplikit/pull/668) [`e3b7d13`](https://github.com/toss/react-simplikit/commit/e3b7d13d355f2778a38c178d144fd254128af47f) Thanks [@mnxmnz](https://github.com/mnxmnz)! - fix(buildContext): update consumers when the set of props passed to `Provider` changes

- [#652](https://github.com/toss/react-simplikit/pull/652) [`721e098`](https://github.com/toss/react-simplikit/commit/721e0981dedeb85a90b814ded84fc75462160246) Thanks [@NIGHTPURI](https://github.com/NIGHTPURI)! - `useControlledState` now types `defaultValue` as `T | (() => T)` to match its existing lazy initialization behavior. For example, `defaultValue: () => 5` infers a `number` state.

  When uncontrolled, `onChange` now follows React's `Object.is` comparison after state updates. An initial `NaN` no longer triggers `onChange` on mount.

- [#673](https://github.com/toss/react-simplikit/pull/673) [`17f096c`](https://github.com/toss/react-simplikit/commit/17f096cdf31a9d3ab3882cdbd87edf962219cc3c) Thanks [@mnxmnz](https://github.com/mnxmnz)! - fix(enableBodyScrollLock): export the `EnableBodyScrollLockOptions` type from the package root

- [#654](https://github.com/toss/react-simplikit/pull/654) [`edcb91b`](https://github.com/toss/react-simplikit/commit/edcb91bfebd2ae1282fff11992dfbfcc9df22651) Thanks [@thyroscope-jihun](https://github.com/thyroscope-jihun)! - fix(useGeolocation): ignore callbacks from stopped or replaced watches

- [#650](https://github.com/toss/react-simplikit/pull/650) [`9d384e5`](https://github.com/toss/react-simplikit/commit/9d384e5a829dfd3223673098768f4e8b6d807ef3) Thanks [@JeongHwan-dev](https://github.com/JeongHwan-dev)! - Correct the documented return type of the deprecated `useDebounce` and `useThrottle`: the returned function always returns `void`.

- [#643](https://github.com/toss/react-simplikit/pull/643) [`8fea565`](https://github.com/toss/react-simplikit/commit/8fea5659cb8b82cdc31956bb665c2ef4830a971c) Thanks [@JeongHwan-dev](https://github.com/JeongHwan-dev)! - fix(usePreservedCallback): call the latest callback from the effects of a child component

- [#644](https://github.com/toss/react-simplikit/pull/644) [`71f2341`](https://github.com/toss/react-simplikit/commit/71f23413d012b9c42ee8d8e8676e09cf952718a4) Thanks [@JeongHwan-dev](https://github.com/JeongHwan-dev)! - fix(useSafeAreaInset): skip the re-render when a resize leaves the insets unchanged

- [#661](https://github.com/toss/react-simplikit/pull/661) [`2eac9e9`](https://github.com/toss/react-simplikit/commit/2eac9e9a40231f9123db56f956cc4f7e23fc5064) Thanks [@JeongHwan-dev](https://github.com/JeongHwan-dev)! - `useCallbackOnce` now resets before layout effects and the effects of child components run. Calling the returned function from those effects no longer runs the callback twice for the same `deps`, or skips it right after `deps` change.

- [#651](https://github.com/toss/react-simplikit/pull/651) [`10f6d88`](https://github.com/toss/react-simplikit/commit/10f6d88915e6f26d556dca4b8c4c6c8299527a84) Thanks [@JeongHwan-dev](https://github.com/JeongHwan-dev)! - Refer to `useLoading`'s state by its name, `loading`, in the `startLoading` description.

- [#649](https://github.com/toss/react-simplikit/pull/649) [`ec61d8b`](https://github.com/toss/react-simplikit/commit/ec61d8beabea2e042d3634e1a5500c60ba301f19) Thanks [@JeongHwan-dev](https://github.com/JeongHwan-dev)! - Correct the `useVisualViewport` docs on `offsetTop`: drop the claim that it turns negative on iOS and that `-offsetTop` is the keyboard height, and point to `useKeyboardHeight` instead.

## 1.0.0

### Major Changes

- [#614](https://github.com/toss/react-simplikit/pull/614) [`c788e66`](https://github.com/toss/react-simplikit/commit/c788e66c2e7959e88f0c9d54fa74fc9ecea009a4) Thanks [@hyesungoh](https://github.com/hyesungoh)! - `useDebouncedCallback` and `useThrottledCallback` now wrap a function with any arguments and return it with a `cancel` method, like `useDebounce` and `useThrottle`. The option that takes the function is renamed from `onChange` to `callback`.

  ```ts
  // before
  const setQueryDebounced = useDebouncedCallback({
    onChange: setQuery,
    timeThreshold: 300,
  });

  // after
  const setQueryDebounced = useDebouncedCallback({
    callback: setQuery,
    debounceMs: 300,
  });
  setQueryDebounced.cancel();

  // replaces useDebounce(search, 300) and useThrottle(track, 100)
  const debouncedSearch = useDebouncedCallback({
    callback: search,
    debounceMs: 300,
  });
  const throttledTrack = useThrottledCallback({
    callback: track,
    throttleMs: 100,
  });
  ```

  The hooks no longer skip a call that repeats the value they forwarded last. Every call that settles, or that the throttle does not drop, now runs `callback`. A state setter such as `setQuery` ends in the same state, because setting the same value again does not change it. A callback with side effects, such as sending an analytics event or a request, now runs again for a repeated value; compare the value inside the callback if you relied on the skip.

  The type parameter is now the type of the function instead of the type of the value. A call such as `useDebouncedCallback<string>({ ... })` no longer compiles; remove the type argument and annotate the parameter of `callback` instead.

  `useImpressionRef` and `ImpressionArea` now skip a repeated start themselves, so `onImpressionStart` still does not fire twice when an element leaves and returns before the end is reported. Their behavior is otherwise unchanged, with one exception: when a component's effects are cleaned up and run again while its state is kept, as inside `<Activity mode="hidden">`, the end reported during cleanup is now followed by a new `onImpressionStart` once the element is seen again. Previously that start was dropped.

- [#549](https://github.com/toss/react-simplikit/pull/549) [`4ee9b53`](https://github.com/toss/react-simplikit/commit/4ee9b53e4361e6083e314b5e01bc54e8b1cd9d72) Thanks [@Antoliny0919](https://github.com/Antoliny0919)! - Rename the useDoubleClick options click, doubleClick, and delay to onClick, onDoubleClick, and delayMs, respectively.

  Rename the initial value parameter of useList, useMap, and useSet from initialState to initialValue.

- [#552](https://github.com/toss/react-simplikit/pull/552) [`d5a46be`](https://github.com/toss/react-simplikit/commit/d5a46be97000eaa8612c3660f5aa966aacbb6fd6) Thanks [@Antoliny0919](https://github.com/Antoliny0919)! - Time-related options and parameters now include `Ms` in their names.
  These option keys are renamed, so existing calls need to be updated:

  - `useDebouncedCallback`: `timeThreshold` → `debounceMs`
  - `useThrottledCallback`: `timeThreshold` → `throttleMs`
  - `useImpressionRef`, `ImpressionArea`: `timeThreshold` → `timeThresholdMs`
  - `useLongPress`: `delay` → `delayMs`
  - `useAvoidKeyboard`: `transitionDuration` → `transitionDurationMs`

  ```ts
  // before
  useDebouncedCallback({ onChange: setQuery, timeThreshold: 300 });
  // after
  useDebouncedCallback({ callback: setQuery, debounceMs: 300 });
  ```

  The positional `wait` parameter of `useDebounce` and `useThrottle` is now `debounceMs` / `throttleMs`. Calls like `useDebounce(fn, 300)` keep working.

- [#630](https://github.com/toss/react-simplikit/pull/630) [`8d361da`](https://github.com/toss/react-simplikit/commit/8d361da708e209cac582570c8f20e3ca6ffd7a30) Thanks [@hyesungoh](https://github.com/hyesungoh)! - Hooks take a value, or a callback and its deps, as positional arguments, and everything else in a trailing options object. A hook that takes only a callback takes one options object. These hooks change to follow that rule. The deprecated `useVisibilityEvent` keeps its old arguments.

  ```ts
  // before
  useLongPress(openMenu, { delay: 500 });
  usePageVisibilityEffect(onVisibilityChange, { immediate: true });
  useIntersectionObserver(onIntersect, { threshold: 0.5 });
  usePreservedCallback(handleSubmit);
  useInputState('', transformValue);
  usePrevious(user, isSameUser);
  usePreservedReference(rawFilters, isSameFilters);
  useOutsideClickEffect(element, close);
  useDebouncedValue(query, 300, { leading: true });
  useThrottledValue(scrollY, 100);
  useDebouncedState('', 300);
  useThrottledState(0, 100);
  useConditionalEffect(effect, [page], isPageChanged);

  // after
  useLongPress({ onLongPress: openMenu, delayMs: 500 });
  usePageVisibilityEffect({ onChange: onVisibilityChange, immediate: true });
  useIntersectionObserver({ onIntersect, threshold: 0.5 });
  usePreservedCallback({ callback: handleSubmit });
  useInputState('', { transformValue });
  usePrevious(user, { equalityFn: isSameUser });
  usePreservedReference(rawFilters, { equalityFn: isSameFilters });
  useOutsideClickEffect(element, { onOutsideClick: close });
  useDebouncedValue(query, { debounceMs: 300, leading: true });
  useThrottledValue(scrollY, { throttleMs: 100 });
  useDebouncedState('', { debounceMs: 300 });
  useThrottledState(0, { throttleMs: 100 });
  useConditionalEffect(effect, [page], { condition: isPageChanged });
  ```

  `usePageVisibilityEffect`, `useDebouncedState` and `useThrottledState` are new in v1. Their lines above apply only if you used `1.0.0-rc.0`.

- [#599](https://github.com/toss/react-simplikit/pull/599) [`144948e`](https://github.com/toss/react-simplikit/commit/144948eb1fb457f238db8b7204afa60bded86549) Thanks [@Choi-Jung-Hyeon](https://github.com/Choi-Jung-Hyeon)! - `useScrollDirection`, `useVisualViewport`, `useNetworkStatus`, `usePageVisibility` and `useSafeAreaInset` no longer initialize state from browser APIs. The first client render now returns the same value as the server, and the browser value arrives after mount. Before, rendering the value caused a hydration mismatch.

  The first render changes in client-only apps too:

  | Hook                 | First render                                      |
  | -------------------- | ------------------------------------------------- |
  | `useScrollDirection` | `position: 0`                                     |
  | `useVisualViewport`  | `viewport: null`                                  |
  | `useNetworkStatus`   | `{}`                                              |
  | `usePageVisibility`  | `{ isVisible: true, visibilityState: 'visible' }` |
  | `useSafeAreaInset`   | `{ top: 0, bottom: 0, left: 0, right: 0 }`        |

- [#561](https://github.com/toss/react-simplikit/pull/561) [`cf2626b`](https://github.com/toss/react-simplikit/commit/cf2626b8457c4986b3f8c7fa050992eb84caf32b) Thanks [@hyesungoh](https://github.com/hyesungoh)! - `subscribeKeyboardHeight` now defaults `immediate` to `true`, matching `useKeyboardHeight`. The callback runs once with the current keyboard height right after subscribing. Pass `immediate: false` to keep the previous behavior. `useKeyboardHeight` and `useAvoidKeyboard` are unaffected.

  ```ts
  // before: the callback waits for the first resize or scroll event
  subscribeKeyboardHeight({ callback });

  // after: the callback also runs once right after subscribing
  subscribeKeyboardHeight({ callback });

  // to keep the previous behavior
  subscribeKeyboardHeight({ callback, immediate: false });
  ```

- [#548](https://github.com/toss/react-simplikit/pull/548) [`15aea8a`](https://github.com/toss/react-simplikit/commit/15aea8a81b788353889c9a941ef5f545cc5f07e8) Thanks [@Antoliny0919](https://github.com/Antoliny0919)! - Replace the `edges` option in `useThrottle` and `useThrottledCallback` with optional `leading` and `trailing` booleans. Both default to `true`, preserving the behavior when options are omitted.

- [#627](https://github.com/toss/react-simplikit/pull/627) [`21fa937`](https://github.com/toss/react-simplikit/commit/21fa93768946cc914a9154ecb733845be80dcd4d) Thanks [@JeongHwan-dev](https://github.com/JeongHwan-dev)! - React 18 or 19 is now required. The `react` peer range is `^18.0.0 || ^19.0.0` instead of `*`.

- [#532](https://github.com/toss/react-simplikit/pull/532) [`78788e2`](https://github.com/toss/react-simplikit/commit/78788e2d70b74fa7eeca2bec2eb297ee4027dfbc) Thanks [@mnxmnz](https://github.com/mnxmnz)! - `useBooleanState`, `useStorageState` and `useCounter` now return `[value, actions]`, matching `useList`, `useMap` and `useSet`. The actions object keeps the same reference across renders.

  ```ts
  // before
  const [isOpen, setTrue, setFalse, toggle] = useBooleanState(false);
  const [token, setToken, refreshToken] = useStorageState<string>('token');
  const { count, increment, decrement, reset, setCount } = useCounter(0);

  // after
  const [isOpen, { setTrue, setFalse, toggle }] = useBooleanState(false);
  const [token, { setValue, refresh }] = useStorageState<string>('token');
  const [count, { increment, decrement, reset, setCount }] = useCounter(0);
  ```

  `useToggle` keeps its `[value, toggle]` signature and now declares its return type, so React 18 consumers no longer see the React 19 `ActionDispatch` type.

- [#564](https://github.com/toss/react-simplikit/pull/564) [`1a0a491`](https://github.com/toss/react-simplikit/commit/1a0a491517903f554f0963d95efb16943edde446) Thanks [@hyesungoh](https://github.com/hyesungoh)! - `useStorageState` now types its state as `T` instead of `Serializable<T>`, so `null` in a union and `interface` types are kept. With `<string | null>`, the state was typed `string` and is now `string | null`.

  Without `serializer` and `deserializer`, the value is stored as JSON and is now checked all the way down. Setting a value with a `Date`, `Map`, class instance, function, `NaN` or `Infinity` anywhere in it throws with its path. Before, such a nested value was silently changed or dropped: a `Date` became a string, a `Map` became `{}`, `NaN` became `null`, and a function disappeared. `defaultValue` is checked on mount, even when storage already holds a value.

  `serializer` and `deserializer` must be passed together. A lone one is a type error and is ignored at runtime. When both are passed, the value is not checked, so a `Date` default works, and the callback parameters are typed from `defaultValue`.

  `refresh` now reads storage again even when the stored string has not changed. Before, it kept the value it had already read. Call `refresh` when `deserializer` changes what it returns for the same stored string. It has not written to storage since 0.4.2.

  ```ts
  // before: the state was typed `string`, though it can be `null`
  const [token] = useStorageState<string | null>('token', {
    defaultValue: null,
  });

  // after: the state is typed `string | null`
  const [token] = useStorageState<string | null>('token', {
    defaultValue: null,
  });

  // before: stored as `{"at":"2026-01-01T00:00:00.000Z"}` and read back as a string
  setValue({ at: new Date() });

  // after: throws "value.at is not JSON-serializable", so store a Date with both functions
  useStorageState('at', {
    defaultValue: new Date(),
    serializer: date => date.toISOString(),
    deserializer: text => new Date(text),
  });
  ```

- [#530](https://github.com/toss/react-simplikit/pull/530) [`c6511ef`](https://github.com/toss/react-simplikit/commit/c6511efd855b43607ee8c512aca9104819585800) Thanks [@mnxmnz](https://github.com/mnxmnz)! - `useInterval` and `useTimeout` now take a single options object, with the callback as `onTick` and `onTimeout` and the delay as `delayMs`. `useInterval` no longer accepts a bare number as its delay.

  ```ts
  // before
  useInterval(poll, 1000);
  useInterval(poll, { delay: 1000, immediate: true });
  useTimeout(close, 3000);

  // after
  useInterval({ onTick: poll, delayMs: 1000 });
  useInterval({ onTick: poll, delayMs: 1000, immediate: true });
  useTimeout({ onTimeout: close, delayMs: 3000 });
  ```

- [#609](https://github.com/toss/react-simplikit/pull/609) [`30b781d`](https://github.com/toss/react-simplikit/commit/30b781d2e8b23f69f996e2f3dab451f5fa153156) Thanks [@Choi-Jung-Hyeon](https://github.com/Choi-Jung-Hyeon)! - `useGeolocation` now restarts a watch started with `startTracking()` when `enableHighAccuracy`, `maximumAge` or `timeout` changes, the same way `mountBehavior: 'watch'` already did. Before, the watch kept its original options until `stopTracking()` and `startTracking()` were called again. A stopped watch is not started again by an option change.

### Minor Changes

- [#545](https://github.com/toss/react-simplikit/pull/545) [`9d16479`](https://github.com/toss/react-simplikit/commit/9d16479f53552bc1d4acad4af26ef1a2c9484a45) Thanks [@hyesungoh](https://github.com/hyesungoh)! - Add `useCallbackOnce`, which runs a callback only once until its `deps` change and has the same signature and behavior as `useCallbackOncePerRender`. `useCallbackOncePerRender` is now deprecated in favor of `useCallbackOnce` and still works as an alias of it. The second example now lists `userId` in the effect's dependencies, because the returned function keeps the same reference and an effect keyed only on it does not run again when `deps` change.

- [#582](https://github.com/toss/react-simplikit/pull/582) [`13d8f84`](https://github.com/toss/react-simplikit/commit/13d8f846a6d9f57a6b5d140fbf874acd462b5894) Thanks [@Antoliny0919](https://github.com/Antoliny0919)! - `useDebounce` and `useThrottle` are now deprecated and will be removed in v2. Use `useDebouncedCallback`, `useDebouncedState` or `useDebouncedValue` instead of `useDebounce`, and `useThrottledCallback`, `useThrottledState` or `useThrottledValue` instead of `useThrottle`.

- [#558](https://github.com/toss/react-simplikit/pull/558) [`71c1a07`](https://github.com/toss/react-simplikit/commit/71c1a078b6a2018479841b48254e4a8a3cc14454) Thanks [@Antoliny0919](https://github.com/Antoliny0919)! - Add `useDebouncedState` and `useThrottledState`, which manage state and return debounced and throttled setters, respectively. Both hooks support `leading` and `trailing` options and cancel pending updates on unmount or when timing options change.

- [#616](https://github.com/toss/react-simplikit/pull/616) [`b9a3c70`](https://github.com/toss/react-simplikit/commit/b9a3c703a010cd1a9daddd3a49d589a0b8c42b62) Thanks [@hyesungoh](https://github.com/hyesungoh)! - Add `useOutsideClickRef`, which returns a callback ref and calls `onOutsideClick` when a click happens outside every element the ref is attached to. One ref can be shared by a trigger and its menu, so the elements no longer need their own state. Pass `enabled: false` to stop listening, for example while the menu is closed. A pointer press that starts inside and is released outside is not treated as an outside click.

- [#546](https://github.com/toss/react-simplikit/pull/546) [`83ae1a3`](https://github.com/toss/react-simplikit/commit/83ae1a3aef35d0ce47872e8312fe9923b6fadcd0) Thanks [@hyesungoh](https://github.com/hyesungoh)! - Add `usePageVisibilityEffect`, which runs a callback when the page visibility changes and pairs by name with `usePageVisibility`, which returns the same value as state. `useVisibilityEvent` is deprecated in favor of `usePageVisibilityEffect` and still works as before with its old arguments. This reverses the note from [#435](https://github.com/toss/react-simplikit/issues/435) that `useVisibilityEvent` is no longer deprecated. It is deprecated again because of the rename, not because it is going away: it keeps working throughout v1 and may be removed in a later major version.

### Patch Changes

- [#544](https://github.com/toss/react-simplikit/pull/544) [`917b09b`](https://github.com/toss/react-simplikit/commit/917b09bcb46ba11df420a6a292a0379f0d149987) Thanks [@hyesungoh](https://github.com/hyesungoh)! - Rename the comparison parameter of `usePrevious` and `usePreservedReference` to `equalityFn`, matching `useControlledState`. `usePrevious` now compares with `Object.is` by default, so rendering `NaN` again no longer overwrites the previous value, and a change between `0` and `-0` is detected.

- [#634](https://github.com/toss/react-simplikit/pull/634) [`799661d`](https://github.com/toss/react-simplikit/commit/799661d42030fe8fbcc99baaf70f68dc2d19725e) Thanks [@JeongHwan-dev](https://github.com/JeongHwan-dev)! - `useMap` no longer creates a new Map when `set` or `remove` changes nothing, so the state keeps the same reference.

- [#633](https://github.com/toss/react-simplikit/pull/633) [`80cfc4f`](https://github.com/toss/react-simplikit/commit/80cfc4f98f01972c36da111f1852fa39ec8d55cb) Thanks [@JeongHwan-dev](https://github.com/JeongHwan-dev)! - `useSet` no longer creates a new Set when `add` or `remove` changes nothing, so the state keeps the same reference.

## 1.0.0-rc.1

### Major Changes

- [#614](https://github.com/toss/react-simplikit/pull/614) [`c788e66`](https://github.com/toss/react-simplikit/commit/c788e66c2e7959e88f0c9d54fa74fc9ecea009a4) Thanks [@hyesungoh](https://github.com/hyesungoh)! - `useDebouncedCallback` and `useThrottledCallback` now wrap a function with any arguments and return it with a `cancel` method, like `useDebounce` and `useThrottle`. The option that takes the function is renamed from `onChange` to `callback`.

  ```ts
  // before
  const setQueryDebounced = useDebouncedCallback({
    onChange: setQuery,
    timeThreshold: 300,
  });

  // after
  const setQueryDebounced = useDebouncedCallback({
    callback: setQuery,
    debounceMs: 300,
  });
  setQueryDebounced.cancel();

  // replaces useDebounce(search, 300) and useThrottle(track, 100)
  const debouncedSearch = useDebouncedCallback({
    callback: search,
    debounceMs: 300,
  });
  const throttledTrack = useThrottledCallback({
    callback: track,
    throttleMs: 100,
  });
  ```

  The hooks no longer skip a call that repeats the value they forwarded last. Every call that settles, or that the throttle does not drop, now runs `callback`. A state setter such as `setQuery` ends in the same state, because setting the same value again does not change it. A callback with side effects, such as sending an analytics event or a request, now runs again for a repeated value; compare the value inside the callback if you relied on the skip.

  The type parameter is now the type of the function instead of the type of the value. A call such as `useDebouncedCallback<string>({ ... })` no longer compiles; remove the type argument and annotate the parameter of `callback` instead.

  `useImpressionRef` and `ImpressionArea` now skip a repeated start themselves, so `onImpressionStart` still does not fire twice when an element leaves and returns before the end is reported. Their behavior is otherwise unchanged, with one exception: when a component's effects are cleaned up and run again while its state is kept, as inside `<Activity mode="hidden">`, the end reported during cleanup is now followed by a new `onImpressionStart` once the element is seen again. Previously that start was dropped.

- [#630](https://github.com/toss/react-simplikit/pull/630) [`8d361da`](https://github.com/toss/react-simplikit/commit/8d361da708e209cac582570c8f20e3ca6ffd7a30) Thanks [@hyesungoh](https://github.com/hyesungoh)! - Hooks take a value, or a callback and its deps, as positional arguments, and everything else in a trailing options object. A hook that takes only a callback takes one options object. These hooks change to follow that rule. The deprecated `useVisibilityEvent` keeps its old arguments.

  ```ts
  // before
  useLongPress(openMenu, { delay: 500 });
  usePageVisibilityEffect(onVisibilityChange, { immediate: true });
  useIntersectionObserver(onIntersect, { threshold: 0.5 });
  usePreservedCallback(handleSubmit);
  useInputState('', transformValue);
  usePrevious(user, isSameUser);
  usePreservedReference(rawFilters, isSameFilters);
  useOutsideClickEffect(element, close);
  useDebouncedValue(query, 300, { leading: true });
  useThrottledValue(scrollY, 100);
  useDebouncedState('', 300);
  useThrottledState(0, 100);
  useConditionalEffect(effect, [page], isPageChanged);

  // after
  useLongPress({ onLongPress: openMenu, delayMs: 500 });
  usePageVisibilityEffect({ onChange: onVisibilityChange, immediate: true });
  useIntersectionObserver({ onIntersect, threshold: 0.5 });
  usePreservedCallback({ callback: handleSubmit });
  useInputState('', { transformValue });
  usePrevious(user, { equalityFn: isSameUser });
  usePreservedReference(rawFilters, { equalityFn: isSameFilters });
  useOutsideClickEffect(element, { onOutsideClick: close });
  useDebouncedValue(query, { debounceMs: 300, leading: true });
  useThrottledValue(scrollY, { throttleMs: 100 });
  useDebouncedState('', { debounceMs: 300 });
  useThrottledState(0, { throttleMs: 100 });
  useConditionalEffect(effect, [page], { condition: isPageChanged });
  ```

  `usePageVisibilityEffect`, `useDebouncedState` and `useThrottledState` are new in v1. Their lines above apply only if you used `1.0.0-rc.0`.

- [#627](https://github.com/toss/react-simplikit/pull/627) [`21fa937`](https://github.com/toss/react-simplikit/commit/21fa93768946cc914a9154ecb733845be80dcd4d) Thanks [@JeongHwan-dev](https://github.com/JeongHwan-dev)! - React 18 or 19 is now required. The `react` peer range is `^18.0.0 || ^19.0.0` instead of `*`.

### Minor Changes

- [#582](https://github.com/toss/react-simplikit/pull/582) [`13d8f84`](https://github.com/toss/react-simplikit/commit/13d8f846a6d9f57a6b5d140fbf874acd462b5894) Thanks [@Antoliny0919](https://github.com/Antoliny0919)! - `useDebounce` and `useThrottle` are now deprecated and will be removed in v2. Use `useDebouncedCallback`, `useDebouncedState` or `useDebouncedValue` instead of `useDebounce`, and `useThrottledCallback`, `useThrottledState` or `useThrottledValue` instead of `useThrottle`.

- [#616](https://github.com/toss/react-simplikit/pull/616) [`b9a3c70`](https://github.com/toss/react-simplikit/commit/b9a3c703a010cd1a9daddd3a49d589a0b8c42b62) Thanks [@hyesungoh](https://github.com/hyesungoh)! - Add `useOutsideClickRef`, which returns a callback ref and calls `onOutsideClick` when a click happens outside every element the ref is attached to. One ref can be shared by a trigger and its menu, so the elements no longer need their own state. Pass `enabled: false` to stop listening, for example while the menu is closed. A pointer press that starts inside and is released outside is not treated as an outside click.

### Patch Changes

- [#634](https://github.com/toss/react-simplikit/pull/634) [`799661d`](https://github.com/toss/react-simplikit/commit/799661d42030fe8fbcc99baaf70f68dc2d19725e) Thanks [@JeongHwan-dev](https://github.com/JeongHwan-dev)! - `useMap` no longer creates a new Map when `set` or `remove` changes nothing, so the state keeps the same reference.

- [#633](https://github.com/toss/react-simplikit/pull/633) [`80cfc4f`](https://github.com/toss/react-simplikit/commit/80cfc4f98f01972c36da111f1852fa39ec8d55cb) Thanks [@JeongHwan-dev](https://github.com/JeongHwan-dev)! - `useSet` no longer creates a new Set when `add` or `remove` changes nothing, so the state keeps the same reference.

## 1.0.0-rc.0

### Major Changes

- [#549](https://github.com/toss/react-simplikit/pull/549) [`4ee9b53`](https://github.com/toss/react-simplikit/commit/4ee9b53e4361e6083e314b5e01bc54e8b1cd9d72) Thanks [@Antoliny0919](https://github.com/Antoliny0919)! - Rename the useDoubleClick options click, doubleClick, and delay to onClick, onDoubleClick, and delayMs, respectively.

  Rename the initial value parameter of useList, useMap, and useSet from initialState to initialValue.

- [#552](https://github.com/toss/react-simplikit/pull/552) [`d5a46be`](https://github.com/toss/react-simplikit/commit/d5a46be97000eaa8612c3660f5aa966aacbb6fd6) Thanks [@Antoliny0919](https://github.com/Antoliny0919)! - Time-related options and parameters now include `Ms` in their names.
  These option keys are renamed, so existing calls need to be updated:

  - `useDebouncedCallback`: `timeThreshold` → `debounceMs`
  - `useThrottledCallback`: `timeThreshold` → `throttleMs`
  - `useImpressionRef`, `ImpressionArea`: `timeThreshold` → `timeThresholdMs`
  - `useLongPress`: `delay` → `delayMs`
  - `useAvoidKeyboard`: `transitionDuration` → `transitionDurationMs`

  ```ts
  // before
  useDebouncedCallback({ onChange: setQuery, timeThreshold: 300 });
  // after
  useDebouncedCallback({ onChange: setQuery, debounceMs: 300 });
  ```

  The positional `wait` parameter of `useDebounce`, `useDebouncedValue`, `useThrottle` and `useThrottledValue` is now `debounceMs` / `throttleMs`. Calls like `useDebounce(fn, 300)` keep working.

- [#599](https://github.com/toss/react-simplikit/pull/599) [`144948e`](https://github.com/toss/react-simplikit/commit/144948eb1fb457f238db8b7204afa60bded86549) Thanks [@Choi-Jung-Hyeon](https://github.com/Choi-Jung-Hyeon)! - `useScrollDirection`, `useVisualViewport`, `useNetworkStatus`, `usePageVisibility` and `useSafeAreaInset` no longer initialize state from browser APIs. The first client render now returns the same value as the server, and the browser value arrives after mount. Before, rendering the value caused a hydration mismatch.

  The first render changes in client-only apps too:

  | Hook                 | First render                                      |
  | -------------------- | ------------------------------------------------- |
  | `useScrollDirection` | `position: 0`                                     |
  | `useVisualViewport`  | `viewport: null`                                  |
  | `useNetworkStatus`   | `{}`                                              |
  | `usePageVisibility`  | `{ isVisible: true, visibilityState: 'visible' }` |
  | `useSafeAreaInset`   | `{ top: 0, bottom: 0, left: 0, right: 0 }`        |

- [#561](https://github.com/toss/react-simplikit/pull/561) [`cf2626b`](https://github.com/toss/react-simplikit/commit/cf2626b8457c4986b3f8c7fa050992eb84caf32b) Thanks [@hyesungoh](https://github.com/hyesungoh)! - `subscribeKeyboardHeight` now defaults `immediate` to `true`, matching `useKeyboardHeight`. The callback runs once with the current keyboard height right after subscribing. Pass `immediate: false` to keep the previous behavior. `useKeyboardHeight` and `useAvoidKeyboard` are unaffected.

  ```ts
  // before: the callback waits for the first resize or scroll event
  subscribeKeyboardHeight({ callback });

  // after: the callback also runs once right after subscribing
  subscribeKeyboardHeight({ callback });

  // to keep the previous behavior
  subscribeKeyboardHeight({ callback, immediate: false });
  ```

- [#548](https://github.com/toss/react-simplikit/pull/548) [`15aea8a`](https://github.com/toss/react-simplikit/commit/15aea8a81b788353889c9a941ef5f545cc5f07e8) Thanks [@Antoliny0919](https://github.com/Antoliny0919)! - Replace the `edges` option in `useThrottle` and `useThrottledCallback` with optional `leading` and `trailing` booleans. Both default to `true`, preserving the behavior when options are omitted.

- [#532](https://github.com/toss/react-simplikit/pull/532) [`78788e2`](https://github.com/toss/react-simplikit/commit/78788e2d70b74fa7eeca2bec2eb297ee4027dfbc) Thanks [@mnxmnz](https://github.com/mnxmnz)! - `useBooleanState`, `useStorageState` and `useCounter` now return `[value, actions]`, matching `useList`, `useMap` and `useSet`. The actions object keeps the same reference across renders.

  ```ts
  // before
  const [isOpen, setTrue, setFalse, toggle] = useBooleanState(false);
  const [token, setToken, refreshToken] = useStorageState<string>('token');
  const { count, increment, decrement, reset, setCount } = useCounter(0);

  // after
  const [isOpen, { setTrue, setFalse, toggle }] = useBooleanState(false);
  const [token, { setValue, refresh }] = useStorageState<string>('token');
  const [count, { increment, decrement, reset, setCount }] = useCounter(0);
  ```

  `useToggle` keeps its `[value, toggle]` signature and now declares its return type, so React 18 consumers no longer see the React 19 `ActionDispatch` type.

- [#564](https://github.com/toss/react-simplikit/pull/564) [`1a0a491`](https://github.com/toss/react-simplikit/commit/1a0a491517903f554f0963d95efb16943edde446) Thanks [@hyesungoh](https://github.com/hyesungoh)! - `useStorageState` now types its state as `T` instead of `Serializable<T>`, so `null` in a union and `interface` types are kept. With `<string | null>`, the state was typed `string` and is now `string | null`.

  Without `serializer` and `deserializer`, the value is stored as JSON and is now checked all the way down. Setting a value with a `Date`, `Map`, class instance, function, `NaN` or `Infinity` anywhere in it throws with its path. Before, such a nested value was silently changed or dropped: a `Date` became a string, a `Map` became `{}`, `NaN` became `null`, and a function disappeared. `defaultValue` is checked on mount, even when storage already holds a value.

  `serializer` and `deserializer` must be passed together. A lone one is a type error and is ignored at runtime. When both are passed, the value is not checked, so a `Date` default works, and the callback parameters are typed from `defaultValue`.

  `refresh` now reads storage again without writing to it. Before, it wrote the current value back: an empty key got `defaultValue`, an unreadable value was replaced with `defaultValue` or removed, and a function stored with `serializer` and `deserializer` was run as an updater. Call `refresh` when `deserializer` changes what it returns for the same stored string.

  ```ts
  // before: the state was typed `string`, though it can be `null`
  const [token] = useStorageState<string | null>('token', {
    defaultValue: null,
  });

  // after: the state is typed `string | null`
  const [token] = useStorageState<string | null>('token', {
    defaultValue: null,
  });

  // before: stored as `{"at":"2026-01-01T00:00:00.000Z"}` and read back as a string
  setValue({ at: new Date() });

  // after: throws "value.at is not JSON-serializable", so store a Date with both functions
  useStorageState('at', {
    defaultValue: new Date(),
    serializer: date => date.toISOString(),
    deserializer: text => new Date(text),
  });
  ```

- [#530](https://github.com/toss/react-simplikit/pull/530) [`c6511ef`](https://github.com/toss/react-simplikit/commit/c6511efd855b43607ee8c512aca9104819585800) Thanks [@mnxmnz](https://github.com/mnxmnz)! - `useInterval` and `useTimeout` now take a single options object, with the callback as `onTick` and `onTimeout` and the delay as `delayMs`. `useInterval` no longer accepts a bare number as its delay.

  ```ts
  // before
  useInterval(poll, 1000);
  useInterval(poll, { delay: 1000, immediate: true });
  useTimeout(close, 3000);

  // after
  useInterval({ onTick: poll, delayMs: 1000 });
  useInterval({ onTick: poll, delayMs: 1000, immediate: true });
  useTimeout({ onTimeout: close, delayMs: 3000 });
  ```

- [#609](https://github.com/toss/react-simplikit/pull/609) [`30b781d`](https://github.com/toss/react-simplikit/commit/30b781d2e8b23f69f996e2f3dab451f5fa153156) Thanks [@Choi-Jung-Hyeon](https://github.com/Choi-Jung-Hyeon)! - `useGeolocation` now restarts a watch started with `startTracking()` when `enableHighAccuracy`, `maximumAge` or `timeout` changes, the same way `mountBehavior: 'watch'` already did. Before, the watch kept its original options until `stopTracking()` and `startTracking()` were called again. A stopped watch is not started again by an option change.

### Minor Changes

- [#545](https://github.com/toss/react-simplikit/pull/545) [`9d16479`](https://github.com/toss/react-simplikit/commit/9d16479f53552bc1d4acad4af26ef1a2c9484a45) Thanks [@hyesungoh](https://github.com/hyesungoh)! - Add `useCallbackOnce`, which runs a callback only once until its `deps` change and has the same signature and behavior as `useCallbackOncePerRender`. `useCallbackOncePerRender` is now deprecated in favor of `useCallbackOnce` and still works as an alias of it. The second example now lists `userId` in the effect's dependencies, because the returned function keeps the same reference and an effect keyed only on it does not run again when `deps` change.

- [#558](https://github.com/toss/react-simplikit/pull/558) [`71c1a07`](https://github.com/toss/react-simplikit/commit/71c1a078b6a2018479841b48254e4a8a3cc14454) Thanks [@Antoliny0919](https://github.com/Antoliny0919)! - Add `useDebouncedState` and `useThrottledState`, which manage state and return debounced and throttled setters, respectively. Both hooks support `leading` and `trailing` options and cancel pending updates on unmount or when timing options change.

- [#546](https://github.com/toss/react-simplikit/pull/546) [`83ae1a3`](https://github.com/toss/react-simplikit/commit/83ae1a3aef35d0ce47872e8312fe9923b6fadcd0) Thanks [@hyesungoh](https://github.com/hyesungoh)! - Add `usePageVisibilityEffect`, which runs a callback when the page visibility changes and pairs by name with `usePageVisibility`, which returns the same value as state. `useVisibilityEvent` is deprecated in favor of `usePageVisibilityEffect` and still works as before, since it is now the same function under its old name. This reverses the note from [#435](https://github.com/toss/react-simplikit/issues/435) that `useVisibilityEvent` is no longer deprecated. It is deprecated again because of the rename, not because it is going away: it keeps working throughout v1 and may be removed in a later major version.

### Patch Changes

- [#544](https://github.com/toss/react-simplikit/pull/544) [`917b09b`](https://github.com/toss/react-simplikit/commit/917b09bcb46ba11df420a6a292a0379f0d149987) Thanks [@hyesungoh](https://github.com/hyesungoh)! - Rename the comparison parameter of `usePrevious` and `usePreservedReference` to `equalityFn`, matching `useControlledState`. `usePrevious` now compares with `Object.is` by default, so rendering `NaN` again no longer overwrites the previous value, and a change between `0` and `-0` is detected.

## 0.4.2

### Patch Changes

- [#605](https://github.com/toss/react-simplikit/pull/605) [`6a916fc`](https://github.com/toss/react-simplikit/commit/6a916fc29f0804cb3de7cb6e94b72e155ccb45bc) Thanks [@KooYS](https://github.com/KooYS)! - `disableBodyScrollLock` (and so `useBodyScrollLock` on unmount) now returns the page to the state it was in before the lock. It puts back the inline `overflow`, `position`, `top`, `left`, `right` and `bottom` styles the `body` had, including `!important`, instead of removing them; a property that other code changed while the body was locked is left as it is. It also jumps back to the saved scroll position with `behavior: 'instant'`; before, when the root element (`html`) had `scroll-behavior: smooth`, the page jumped to the top and animated back to that position.

- [#592](https://github.com/toss/react-simplikit/pull/592) [`1ead5b0`](https://github.com/toss/react-simplikit/commit/1ead5b00c6607aafb3725af26b129af40ac51d57) Thanks [@Choi-Jung-Hyeon](https://github.com/Choi-Jung-Hyeon)! - `useList`, `useSet` and `useMap` no longer serialize `initialState` with `JSON.stringify` on every render. Before, they threw on the first render when the initial values held a `BigInt` or a circular object. `reset` now always uses the latest `initialState`; for `useSet` and `useMap` it used to keep the first `Set` or `Map` it was given.

- [#615](https://github.com/toss/react-simplikit/pull/615) [`515b10e`](https://github.com/toss/react-simplikit/commit/515b10e5717cf216f336db47cef41e481c910678) Thanks [@h00ns](https://github.com/h00ns)! - `useOutsideClickEffect` no longer calls the callback for the click that rendered its container. React runs the effects of a click's update before that click reaches `document`, so a popup opened by a button outside it closed again on the same click. Whenever a new container element appears, including on the first render, clicks are now ignored until a `setTimeout(0)` fires. A test that clicks outside right after rendering needs to wait for that timer first, for example with `await act(() => new Promise(resolve => setTimeout(resolve, 0)))`, or `vi.advanceTimersByTime(0)` with fake timers.

- [#602](https://github.com/toss/react-simplikit/pull/602) [`5fa5149`](https://github.com/toss/react-simplikit/commit/5fa5149e6da96125d0a9530d40c4a4446948621f) Thanks [@JeongHwan-dev](https://github.com/JeongHwan-dev)! - `subscribeKeyboardHeight` now delivers the latest keyboard height once the throttle window ends. Before, events that fired while a window was open were dropped, so a keyboard animation that finished inside the window left the callback at an intermediate height.

- [#591](https://github.com/toss/react-simplikit/pull/591) [`8c56151`](https://github.com/toss/react-simplikit/commit/8c56151efc7c2291f5c1e81cbd542c901f35554f) Thanks [@Choi-Jung-Hyeon](https://github.com/Choi-Jung-Hyeon)! - `SwitchCase` now only matches keys defined on `caseBy` itself. Before, a value such as `'toString'` or `'constructor'` matched a method inherited from `Object.prototype`, so the component rendered `[object Undefined]` or threw instead of rendering `defaultComponent`.

- [#594](https://github.com/toss/react-simplikit/pull/594) [`ac96b38`](https://github.com/toss/react-simplikit/commit/ac96b383a34255e7cb823f4fa38bf57e13351748) Thanks [@Choi-Jung-Hyeon](https://github.com/Choi-Jung-Hyeon)! - `useGeolocation` no longer leaves `loading` stuck at `true` when `stopTracking()` is called before the first position arrives. A watch started with `startTracking()` also keeps running when a position option such as `enableHighAccuracy` changes. Before, the watch was cleared without being restarted while `isTracking` stayed `true`.

- [#603](https://github.com/toss/react-simplikit/pull/603) [`a07827f`](https://github.com/toss/react-simplikit/commit/a07827fc00adc89003e1304b40572ee94b1ca9fc) Thanks [@JeongHwan-dev](https://github.com/JeongHwan-dev)! - `useIntersectionObserver` now passes the latest entry of a batch to the callback. Before, it read only the first entry, so when an element entered and left the viewport within one observer tick the callback received the stale "entered" entry and missed the exit.

- [#598](https://github.com/toss/react-simplikit/pull/598) [`cd66595`](https://github.com/toss/react-simplikit/commit/cd665952b58c1c0586ad1c0bfcf4b6ea013e3c46) Thanks [@Choi-Jung-Hyeon](https://github.com/Choi-Jung-Hyeon)! - `useScrollDirection` re-checks `window.scrollY` when the throttle timer ends. Before, a scroll that stopped inside the throttle window left `position` stale.

- [#596](https://github.com/toss/react-simplikit/pull/596) [`d48b1eb`](https://github.com/toss/react-simplikit/commit/d48b1eb5ec445ad03ce4f96bf5adc7ae69517330) Thanks [@Choi-Jung-Hyeon](https://github.com/Choi-Jung-Hyeon)! - `useStorageState`'s `refreshState` no longer writes to storage. Before, it wrote the current snapshot back, so calling it on an empty key persisted `defaultValue`.

## 0.4.1

### Patch Changes

- [#584](https://github.com/toss/react-simplikit/pull/584) [`bc52fc4`](https://github.com/toss/react-simplikit/commit/bc52fc411dbbbe63c0e40bb4bfa6a9bcd5280791) Thanks [@JeongHwan-dev](https://github.com/JeongHwan-dev)! - `useStorageState` now returns the current `defaultValue` when the key is not stored and `defaultValue` or `key` changes between renders. The snapshot cache only compared the raw stored string, so two absent keys both read as `null` and the default parsed on the first render was returned forever. `defaultValue` is compared by structure, so an inline object or array default keeps the same reference across renders.

- [#585](https://github.com/toss/react-simplikit/pull/585) [`7327f02`](https://github.com/toss/react-simplikit/commit/7327f023ae9f089070aaa40e92e84a03a58d4f99) Thanks [@JeongHwan-dev](https://github.com/JeongHwan-dev)! - `useStorageState` now subscribes to storage changes once per key instead of on every render. The subscribe function handed to `useSyncExternalStore` was recreated each render, so React tore down and re-registered the internal listener and the `window` `storage` listener on every commit.

- [#583](https://github.com/toss/react-simplikit/pull/583) [`245f57c`](https://github.com/toss/react-simplikit/commit/245f57cff00317b007a0c76acf9485bb48cc5c76) Thanks [@JeongHwan-dev](https://github.com/JeongHwan-dev)! - `useVisibilityEvent` now keeps one `visibilitychange` listener for the life of the component. The listener was keyed on the `callback` reference, so an inline callback removed and re-added it on every render, and with `immediate: true` a callback that updated state re-ran on every render, which could loop forever. The callback is now preserved and always sees the latest closure.

## 0.4.0

### Minor Changes

- [#574](https://github.com/toss/react-simplikit/pull/574) [`402995e`](https://github.com/toss/react-simplikit/commit/402995eea8b2db6dd99b2c0adebf07df8d5684e9) Thanks [@DongEun02](https://github.com/DongEun02)! - Pass the previous state value as the second argument to useInputState's transformValue callback.

- [#571](https://github.com/toss/react-simplikit/pull/571) [`a62e7d6`](https://github.com/toss/react-simplikit/commit/a62e7d69c46287984bd67a0d9109bed2de7cd665) Thanks [@hyesungoh](https://github.com/hyesungoh)! - The emitted declarations of `usePreservedCallback`, `useDebounce`, `useThrottle` and `useCallbackOncePerRender` now name their callback parameter type `CallerTypedArgs` instead of `any[]`. It is the same type, so they accept the same callbacks. `useThrottle` also constrains the callback's return type to `unknown` instead of `any`, which accepts the same callbacks.

  The throttled function returned by `useThrottle` now accepts the callback's parameters instead of `any[]`, so calling it with arguments the callback does not take is a type error. The return types of `useThrottle` and `useDebounce` are now written out in their declarations, so a consumer that emits declarations can export their result without a TS2742 error.

### Patch Changes

- [#572](https://github.com/toss/react-simplikit/pull/572) [`cf0dd83`](https://github.com/toss/react-simplikit/commit/cf0dd83e46dc75bec4d5535d50d8ba903d57edb6) Thanks [@GamjaIsMine02](https://github.com/GamjaIsMine02)! - Document that `useOutsideClickEffect` accepts `null` entries in container arrays, matching its existing type and behavior.

- [#569](https://github.com/toss/react-simplikit/pull/569) [`8ead31d`](https://github.com/toss/react-simplikit/commit/8ead31d229ace4dd59a12ff8cfc4081518e2e29c) Thanks [@GamjaIsMine02](https://github.com/GamjaIsMine02)! - Mark `useImpressionRef`'s `rootMargin` option as optional in the JSDoc and documentation, matching its existing type.

- [#575](https://github.com/toss/react-simplikit/pull/575) [`5a21c39`](https://github.com/toss/react-simplikit/commit/5a21c399616198eb48068f6095231eec73f60de6) Thanks [@GamjaIsMine02](https://github.com/GamjaIsMine02)! - Allow readonly arrays as the initial state and `setAll` input of `useList`.

- [#579](https://github.com/toss/react-simplikit/pull/579) [`8828710`](https://github.com/toss/react-simplikit/commit/882871012fee6c7bd3684b57c238f0a1199a49f9) Thanks [@KooYS](https://github.com/KooYS)! - `useDoubleClick` now runs `click` immediately for clicks that carry no click count (`event.detail === 0`), such as Enter/Space on a native button or a programmatic `element.click()`. The handler only recognised `detail` 1 and 2, so these clicks were dropped, and they also cancelled a pending mouse click. `doubleClick` is still only called for `detail === 2`.

- [#577](https://github.com/toss/react-simplikit/pull/577) [`89ad72e`](https://github.com/toss/react-simplikit/commit/89ad72e5663f6c9d7b00af4090136b0f81ff00a3) Thanks [@rjsgud49](https://github.com/rjsgud49)! - `useLoading` now keeps `loading` as `true` until every promise passed to `startLoading` has settled. Before, when two calls overlapped, the first promise to settle set `loading` to `false` while the other was still pending.

- [#576](https://github.com/toss/react-simplikit/pull/576) [`7e8c88a`](https://github.com/toss/react-simplikit/commit/7e8c88ac92e82fbd1e1ab8a5f9b1b897b024c2d1) Thanks [@rjsgud49](https://github.com/rjsgud49)! - `useLongPress` no longer calls `onClick` twice for a tap on touch devices. After `touchend`, browsers fire emulated `mousedown`/`mouseup` events on the same element, and the hook handled them as a second, mouse press. That also called `onClick` after `onLongPressEnd` when the long press came from touch. Mouse presses that start within 1 second of a touch event are now ignored.

- [#567](https://github.com/toss/react-simplikit/pull/567) [`d8e8147`](https://github.com/toss/react-simplikit/commit/d8e8147720b441f21000f46b8b618212af99d827) Thanks [@rjsgud49](https://github.com/rjsgud49)! - `useScrollDirection` no longer stops tracking scroll when `throttleMs` changes, or the component's effects re-run, while a throttle window is still open. The cleanup cleared the pending timer but left its id in the ref, so the next listener treated every scroll as throttled.

- [#578](https://github.com/toss/react-simplikit/pull/578) [`4b9a4aa`](https://github.com/toss/react-simplikit/commit/4b9a4aa4d6b187390e3102b131b49962199aee9d) Thanks [@mmporong](https://github.com/mmporong)! - Mark `useMap`'s `initialState` parameter as optional in the JSDoc and documentation, matching its existing default of `new Map()`.

## 0.3.3

### Patch Changes

- [#551](https://github.com/toss/react-simplikit/pull/551) [`5ed94bd`](https://github.com/toss/react-simplikit/commit/5ed94bd919188181ec23b22756e7c7fbeabf22d6) Thanks [@theluckystrike](https://github.com/theluckystrike)! - The JSDoc of `useCounter` now marks `options` as optional, matching its `= {}` default, so the generated API pages and the agent skill no longer list it as required.

- [#557](https://github.com/toss/react-simplikit/pull/557) [`ffa5c36`](https://github.com/toss/react-simplikit/commit/ffa5c36b37b93081a03249cd291511d9c902aa09) Thanks [@mnxmnz](https://github.com/mnxmnz)! - The JSDoc of `useIsomorphicLayoutEffect` now states that the effect never runs on the server and that the hook only avoids the `useLayoutEffect` warning that React 18 and earlier emit during server-side rendering, and no longer claims it supports both client and server environments.

## 0.3.2

### Patch Changes

- [#508](https://github.com/toss/react-simplikit/pull/508) [`aaacc83`](https://github.com/toss/react-simplikit/commit/aaacc83fe953388cbff992161d1eda38934b926c) Thanks [@hyesungoh](https://github.com/hyesungoh)! - The JSDoc of every public export now declares its generic parameters with `@template`, and the `@returns` members of `useNetworkStatus` and `usePageVisibility` carry their types, so editors that read the published `.d.ts` comments see the same signatures the documentation shows. The English API pages were regenerated from JSDoc after fixing the generator: return descriptions keep their first word, optional parameters are marked with `?`, each `@example` renders in its own code block, nested return items are read per line, and angle brackets in descriptions no longer disappear on the page.

- [#509](https://github.com/toss/react-simplikit/pull/509) [`50b68ee`](https://github.com/toss/react-simplikit/commit/50b68ee6deb93b71abe3fc7aaab8c8d4bf8da3f8) Thanks [@hyesungoh](https://github.com/hyesungoh)! - The JSDoc of `useBodyScrollLock`, `useKeyboardHeight`, `useNetworkStatus`, `usePageVisibility`, `useScrollDirection` and `useVisualViewport` now carries the examples and notes that previously existed only in the Korean documentation, as captioned `@example` blocks and a `@remarks` section, so the generated English pages and editor hovers show the same guidance.

## 0.3.1

### Patch Changes

- [#486](https://github.com/toss/react-simplikit/pull/486) [`64d0c6e`](https://github.com/toss/react-simplikit/commit/64d0c6ec6e9278651b4e4dea95a0d4a39df12914) Thanks [@hyesungoh](https://github.com/hyesungoh)! - `buildContext` now sets `displayName` on the returned `Provider` to `` `${contextName}Provider` ``, so React DevTools shows which context a provider belongs to instead of a bare `Provider`. The documentation example also passed `null` as the default values, which the signature rejects; it now passes an object.

- [#484](https://github.com/toss/react-simplikit/pull/484) [`c974fdc`](https://github.com/toss/react-simplikit/commit/c974fdcfe86c496433898be259bc77fdeea5b013) Thanks [@hyesungoh](https://github.com/hyesungoh)! - `useControlledState` now applies multiple `setValue` calls in the same tick in order when uncontrolled, instead of computing each from the value captured at render. This affects both function updates and plain values: `setValue(prev => prev + 3)` twice now adds 6 instead of 3, and `setValue('b')` followed by `setValue('a')` from a current value of `'a'` now settles on `'a'` instead of `'b'`.

  As a consequence, in uncontrolled mode `onChange` is called once after the state commits with the final value, rather than synchronously on every `setValue` call. A parent that mirrors `onChange` into its own state therefore renders once more per update, no call is made when the final value equals the previous one, and a change reported by a component that unmounts in the same commit is dropped. Under StrictMode a single change is now reported once instead of twice.

  Controlled mode is unchanged: it still computes from the current `value` prop, so two function updates in the same tick see the same previous value.

- [#486](https://github.com/toss/react-simplikit/pull/486) [`64d0c6e`](https://github.com/toss/react-simplikit/commit/64d0c6ec6e9278651b4e4dea95a0d4a39df12914) Thanks [@hyesungoh](https://github.com/hyesungoh)! - `mergeRefs` now forwards the cleanup functions that callback refs can return since React 19. When at least one of the merged refs returns a cleanup, the merged ref returns one as well, so React runs those cleanups on detach instead of calling the callbacks with `null`; refs that returned nothing are still reset to `null` inside that cleanup. When no ref returns a cleanup the merged ref returns nothing, as before, so React 18 keeps its existing `null` call and does not warn.

## 0.3.0

### Minor Changes

- [#471](https://github.com/toss/react-simplikit/pull/471) [`edddd4b`](https://github.com/toss/react-simplikit/commit/edddd4bdc2b4e86158e1d59fdcd71f9d4f084ec3) Thanks [@hyesungoh](https://github.com/hyesungoh)! - Add `useDebouncedValue` and `useThrottledValue`. Both take a value the caller owns and return a delayed copy of it: `useDebouncedValue(value, wait, { leading?, trailing? })` follows the value `wait` milliseconds after the last change, and `useThrottledValue(value, wait, { leading?, trailing? })` follows it at most once per `wait` milliseconds. They pair with the existing `useDebouncedCallback` and `useThrottledCallback`, which wrap a setter instead of a value.

- [#479](https://github.com/toss/react-simplikit/pull/479) [`72ed16e`](https://github.com/toss/react-simplikit/commit/72ed16e9bccabaa5b06ca408885b4440461574ad) Thanks [@Antoliny0919](https://github.com/Antoliny0919)! - Add lazy initializer support to useBooleanState.

- [#469](https://github.com/toss/react-simplikit/pull/469) [`cc8b69e`](https://github.com/toss/react-simplikit/commit/cc8b69e466b1ad11089bc5aca32c898c5c7204ea) Thanks [@DongEun02](https://github.com/DongEun02)! - Add lazy initializer support to useInputState.

### Patch Changes

- [#483](https://github.com/toss/react-simplikit/pull/483) [`6605918`](https://github.com/toss/react-simplikit/commit/66059185a194537b1b73224254683302324b9271) Thanks [@chungyo](https://github.com/chungyo)! - Use the updated callback when useRefEffect dependencies change during DOM ref attachment.

- [#482](https://github.com/toss/react-simplikit/pull/482) [`163ac5c`](https://github.com/toss/react-simplikit/commit/163ac5cc8418458d3c4c53624332ce6cb2d11109) Thanks [@chungyo](https://github.com/chungyo)! - Fix `useStorageState` retaining stale state when another tab clears localStorage.

- [#470](https://github.com/toss/react-simplikit/pull/470) [`52ed163`](https://github.com/toss/react-simplikit/commit/52ed163a7273faad99d1cf5fa7877b2a8a1c2e5f) Thanks [@hyesungoh](https://github.com/hyesungoh)! - `useThrottle` with `edges: ['trailing']` now invokes once per `wait` while calls keep coming in, instead of waiting for the calls to stop. `useThrottledCallback` and `useDebouncedCallback` now keep a single throttle or debounce across calls: `useThrottledCallback` forwards a stream of distinct values at most once per `timeThreshold` instead of every time, and `useDebouncedCallback` with `leading: true` forwards the first value of a burst once instead of every value immediately. Sharing one instance has two further consequences. A call carrying the same value as the last forwarded one is still skipped, but it now occupies a window, so a different value arriving inside that window waits for the window to close. And changing `timeThreshold`, `edges`, `leading` or `trailing` while a value is pending discards that pending value instead of forwarding it. `useImpressionRef` and `ImpressionArea` inherit the `useDebouncedCallback` change: an impression that ends within `timeThreshold` of its start now reports `onImpressionEnd` on the trailing edge rather than immediately, and an end still pending when the element unmounts is emitted during cleanup instead of being dropped.

- [#467](https://github.com/toss/react-simplikit/pull/467) [`92cbb34`](https://github.com/toss/react-simplikit/commit/92cbb349454a1b54f60db3edd1037240677984e4) Thanks [@constantly-dev](https://github.com/constantly-dev)! - `useIntersectionObserver` no longer recreates the underlying `IntersectionObserver` on every render when an inline `options` object is passed. It now recreates it only when `root`, `rootMargin`, or `threshold` actually change.

- [#473](https://github.com/toss/react-simplikit/pull/473) [`6f6361c`](https://github.com/toss/react-simplikit/commit/6f6361c38a5a951a813df8d033d60f6e7754a6d5) Thanks [@JetProc](https://github.com/JetProc)! - Cancel pending useLongPress timers when the component unmounts, preventing
  onLongPress from firing after unmount.

## 0.2.0

### Minor Changes

- [#446](https://github.com/toss/react-simplikit/pull/446) [`0b66d40`](https://github.com/toss/react-simplikit/commit/0b66d40e56b4a183fd1fc5dce8a685e2a0da2839) Thanks [@hyesungoh](https://github.com/hyesungoh)! - `useDebouncedCallback` and `useThrottledCallback` now accept any value type: `onChange` is typed `(newValue: T) => void` instead of `(newValue: boolean) => void`, so a debounced search query or a throttled scroll position no longer needs a cast. Existing boolean callers are unaffected.

  `useDebouncedCallback` no longer drops a first call of `false`. It compared incoming values against a seed of `false`, so the very first `false` looked redundant and was never forwarded; the comparison now starts from a sentinel, as `useThrottledCallback` already did. A `false` that arrives while an initial `true` is still pending now replaces it instead of being ignored.

  `useImpressionRef` no longer emits `onImpressionEnd` for an element that was never impressed.

### Patch Changes

- [#450](https://github.com/toss/react-simplikit/pull/450) [`a4251a3`](https://github.com/toss/react-simplikit/commit/a4251a30aafbfabc61e6cc9a80de1af86936bb2a) Thanks [@hyesungoh](https://github.com/hyesungoh)! - `useDebouncedCallback` and `useThrottledCallback` no longer forward a stale value when the caller returns to the last forwarded one. Calling with `'seo'` and then `'seoul'` right after `'seoul'` had already been forwarded used to skip the second call as a duplicate without cancelling the pending `'seo'`, so `onChange('seo')` fired anyway. The pending call is now cancelled first. For `useThrottledCallback` this only showed with `edges: ['trailing']`; the default leading edge forwards the intermediate value immediately and masked it.

- [#452](https://github.com/toss/react-simplikit/pull/452) [`fd312f5`](https://github.com/toss/react-simplikit/commit/fd312f589430154d38b7d5d5998f1f20ceb0be54) Thanks [@hyesungoh](https://github.com/hyesungoh)! - JSDoc corrections that show up in editor hover. `useIntersectionObserver`'s `options.root` is typed `Element | Document | null` instead of `boolean`. `useList` and `useSet` now declare their generic parameter, their optional initial state and every member they return. `mergeProps` and `mergeRefs` mark their rest parameter as one, so the documented signature matches the implementation.

- [#456](https://github.com/toss/react-simplikit/pull/456) [`65ce435`](https://github.com/toss/react-simplikit/commit/65ce435abfca276f2a22c01b6ff50dc5530831fc) Thanks [@mnxmnz](https://github.com/mnxmnz)! - Re-export the `SafeAreaInset` type from the package root. `@react-simplikit/mobile` exported it, but it was dropped when that package was absorbed into the root entry, leaving `import type { SafeAreaInset }` with no replacement.

- [#435](https://github.com/toss/react-simplikit/pull/435) [`9e05182`](https://github.com/toss/react-simplikit/commit/9e051826418a852996ae851a7f8c8e53c1408852) Thanks [@hyesungoh](https://github.com/hyesungoh)! - `useDoubleClick`, `useGeolocation`, `useImpressionRef`, `useIntersectionObserver`, `useLongPress`, `useOutsideClickEffect`, `useStorageState` and `useVisibilityEvent` are no longer marked `@deprecated`. They are maintained hooks again: editors stop rendering them struck-through, and no removal is planned.

## 0.1.0

### Minor Changes

- [#437](https://github.com/toss/react-simplikit/pull/437) [`fe2226d`](https://github.com/toss/react-simplikit/commit/fe2226d5fbfcd305ab888cef83450f7f0e1caa77) Thanks [@mnxmnz](https://github.com/mnxmnz)! - Absorb `@react-simplikit/mobile` into the root export of `react-simplikit`. Update imports from `@react-simplikit/mobile` to `react-simplikit`; the exported APIs are unchanged. The `@react-simplikit/mobile` npm package will be deprecated with a pointer to `react-simplikit` after this release.

### Patch Changes

- [#423](https://github.com/toss/react-simplikit/pull/423) [`36e3e4c`](https://github.com/toss/react-simplikit/commit/36e3e4ccbd9c7a45bda18f33dcb514c97f387cbb) Thanks [@Antoliny0919](https://github.com/Antoliny0919)! - The returned handler was typed as `ChangeEventHandler<HTMLInputElement>`, so passing it to a `<textarea>` raised a type error even though the runtime behavior was identical. The handler is now typed as `ChangeEventHandler<HTMLInputElement | HTMLTextAreaElement>`, so it can be attached to both `<input>` and `<textarea>` elements.

- [#424](https://github.com/toss/react-simplikit/pull/424) [`1ac0166`](https://github.com/toss/react-simplikit/commit/1ac0166d8f41c1159d004bd9c8192f2e59f6efc8) Thanks [@hyesungoh](https://github.com/hyesungoh)! - fix(core): opt the remaining React Compiler-incompatible hooks out with `'use no memo'`

## 0.0.53

### Patch Changes

- [#379](https://github.com/toss/react-simplikit/pull/379) [`e2030a2`](https://github.com/toss/react-simplikit/commit/e2030a2deac81fb247b9f601fab19d87a067cc9c) Thanks [@lumirlumir](https://github.com/lumirlumir)! - fix(usePrevious): opt out `usePrevious` hook from React Compiler

- [#404](https://github.com/toss/react-simplikit/pull/404) [`cac80cb`](https://github.com/toss/react-simplikit/commit/cac80cb41897b834bb3661336faa84197c558c1e) Thanks [@bbjbc](https://github.com/bbjbc)! - fix(useThrottledCallback): invoke the callback when the first value is `false`

  The hook skips redundant invocations by comparing the incoming value against the last one it forwarded, but that comparison was seeded with `false`. Because the hook takes no initial value from the caller, a first call of `false` looked redundant and was dropped — so consumers whose state starts as `true` lost the transition back to `false`. The comparison now starts from a sentinel, so the first call is always forwarded regardless of its value.

## 0.0.52

### Patch Changes

- [#401](https://github.com/toss/react-simplikit/pull/401) [`9b93d29`](https://github.com/toss/react-simplikit/commit/9b93d299e9b105d060f2700b27ffb63001b88de3) Thanks [@hyesungoh](https://github.com/hyesungoh)! - Switched the build output from a single bundled file per package to per-module files, so bundlers can tree-shake unused exports at file granularity instead of relying on dead-code elimination inside one large bundle.

  The public API and runtime behavior are unchanged. For an app importing a single hook, this cuts the amount of code a bundler has to include: `react-simplikit`'s `useToggle` drops from 5363 B to 102 B minified, and `@react-simplikit/mobile`'s `useNetworkStatus` drops from 981 B to 570 B minified.

  The only user-visible change is packaging: output files are now `.mjs`/`.cjs` with `.d.mts`/`.d.cts` type declarations instead of a flat bundle, and for `react-simplikit` the `esm/` directory has been removed (`@react-simplikit/mobile` never had one — it always emitted to `dist/`). This does not affect the published `exports` map, so `import`/`require` usage is unaffected — only projects that deep-imported internal build paths (which were never part of the public `exports`) would be impacted.

## 0.0.51

### Patch Changes

- [#351](https://github.com/toss/react-simplikit/pull/351) [`da1f51c`](https://github.com/toss/react-simplikit/commit/da1f51cc9b860dde91dcfd120605eb6a93de3b55) Thanks [@eunwoo-levi](https://github.com/eunwoo-levi)! - fix(core/hooks): call cleanup when unmount occurs before async effect resolves

- [#352](https://github.com/toss/react-simplikit/pull/352) [`fa3daa5`](https://github.com/toss/react-simplikit/commit/fa3daa52d18644ac90a35fc8a79501eae7bb0269) Thanks [@eunwoo-levi](https://github.com/eunwoo-levi)! - fix(core/hooks): prevent immediate callback from re-firing when enabled is toggled

## 0.0.50

### Patch Changes

- [#362](https://github.com/toss/react-simplikit/pull/362) [`fc9b1dc`](https://github.com/toss/react-simplikit/commit/fc9b1dcc2be7902ffe487c5868180317b9f07730) Thanks [@guesung](https://github.com/guesung)! - refactor(core): narrow types in `debounce` utility to reduce `any` usage

- [#259](https://github.com/toss/react-simplikit/pull/259) [`1d9ec79`](https://github.com/toss/react-simplikit/commit/1d9ec7984899d1d8dcda16d15efa66f458c347fa) Thanks [@wo-o29](https://github.com/wo-o29)! - refactor(useCounter): extract validateValue as pure function and remove unnecessary useCallback

- [#272](https://github.com/toss/react-simplikit/pull/272) [`75ab148`](https://github.com/toss/react-simplikit/commit/75ab1484a1af68a2f27fa31da8f6094f0c63d37f) Thanks [@wo-o29](https://github.com/wo-o29)! - refactor(usePrevious): remove unnecessary `undefined` from compare argument and return type

## 0.0.49

### Patch Changes

- [#339](https://github.com/toss/react-simplikit/pull/339) [`e5f6cac`](https://github.com/toss/react-simplikit/commit/e5f6cacd0bc93c03f361d0c825424937bc141809) Thanks [@sukvvon](https://github.com/sukvvon)! - feat(core/hooks): add 'useSet' hook

- [#219](https://github.com/toss/react-simplikit/pull/219) [`2a901bb`](https://github.com/toss/react-simplikit/commit/2a901bb903f4663571c7649769d3e29c9e844332) Thanks [@sukvvon](https://github.com/sukvvon)! - feat(core/hooks): add 'useIsClient' hook

- [#273](https://github.com/toss/react-simplikit/pull/273) [`ffc61bb`](https://github.com/toss/react-simplikit/commit/ffc61bb998fdaf129fff12e5e7515007ca5eeb51) Thanks [@wo-o29](https://github.com/wo-o29)! - docs: Add generic type support to useRefEffect interface

- [#278](https://github.com/toss/react-simplikit/pull/278) [`278b117`](https://github.com/toss/react-simplikit/commit/278b117152f8f01c54a66fc91c7c4c03fc74f7d9) Thanks [@wo-o29](https://github.com/wo-o29)! - fix: Replace array index keys with child keys in Separated

- [#347](https://github.com/toss/react-simplikit/pull/347) [`9a358e2`](https://github.com/toss/react-simplikit/commit/9a358e28e5407ab93c41dec486d932bbc9c42a64) Thanks [@eunwoo-levi](https://github.com/eunwoo-levi)! - use named functions in useEffect callbacks for better stack traces

- [#345](https://github.com/toss/react-simplikit/pull/345) [`35d13f8`](https://github.com/toss/react-simplikit/commit/35d13f8fb0aa12dd2c1e5aa15ae18f823ec323fd) Thanks [@eunwoo-levi](https://github.com/eunwoo-levi)! - fix useInterval to use globalThis instead of window for platform independence

- [`68e7ac8`](https://github.com/toss/react-simplikit/commit/68e7ac86650026709f2be7498c830dfe5cfdc2e1) Thanks [@sukvvon](https://github.com/sukvvon)! - feat(core/hooks): add 'useList' hook

- [`4b0c59e`](https://github.com/toss/react-simplikit/commit/4b0c59edb599406535a479c1f099a272c399ee99) Thanks [@sukvvon](https://github.com/sukvvon)! - feat(core/hooks): add 'useThrottledCallback' hook

- [#333](https://github.com/toss/react-simplikit/pull/333) [`4254542`](https://github.com/toss/react-simplikit/commit/4254542e481374c7f0e4de6dbacdfd10f076e529) Thanks [@dlsxjzld](https://github.com/dlsxjzld)! - remove window prefix from setTimeout and clearTimeout for platform-independent

## 0.0.48

### Patch Changes

- [#318](https://github.com/toss/react-simplikit/pull/318) [`466e3ce`](https://github.com/toss/react-simplikit/commit/466e3ceab51a499abb141bc1fe138d9109cc0df5) Thanks [@kimyouknow](https://github.com/kimyouknow)! - Fix broken package exports by moving main/types/module/exports from publishConfig to top-level package.json fields

  npm does not support publishConfig field overrides for manifest fields like main, types, and exports. The previous versions (react-simplikit@0.0.47, @react-simplikit/mobile@0.0.1) were published with incorrect entry points because publishConfig overrides were not applied during `npm publish`.

## 0.0.47

### Patch Changes

- [#316](https://github.com/toss/react-simplikit/pull/316) [`5b2eeba`](https://github.com/toss/react-simplikit/commit/5b2eeba659206cf9577dd57796a4770d07a33f62) Thanks [@kimyouknow](https://github.com/kimyouknow)! - Deprecate hooks that depend on browser-specific APIs

  The following hooks are now marked as deprecated:

  - `useDoubleClick`
  - `useGeolocation`
  - `useImpressionRef`
  - `useIntersectionObserver`
  - `useLongPress`
  - `useOutsideClickEffect`
  - `useStorageState`
  - `useVisibilityEvent`

  These hooks will be removed in a future major version as react-simplikit is now focused on platform-independent, pure state/logic hooks.

## 0.0.46

### Patch Changes

- [#292](https://github.com/toss/react-simplikit/pull/292) [`afaafd3`](https://github.com/toss/react-simplikit/commit/afaafd397a8c23caf26d8eb3167a31a06a864b2f) Thanks [@kimyouknow](https://github.com/kimyouknow)! - verify changeset automation workflow
