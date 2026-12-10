---
'react-simplikit': major
---

pr: #630

Hooks take a value, or a callback and its deps, as positional arguments, and everything else in a trailing options object. A hook that takes only a callback takes one options object. These hooks change to follow that rule. The deprecated `useVisibilityEvent` keeps its old arguments.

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
