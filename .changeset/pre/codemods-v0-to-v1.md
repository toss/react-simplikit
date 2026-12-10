---
'@react-simplikit/codemods': patch
---

pr: #623

Add the `v0-to-v1` transform: `npx @react-simplikit/codemods v0-to-v1 <path>` rewrites `react-simplikit` v0 call sites to the v1 API. It destructures the `[value, actions]` returns of `useBooleanState`, `useStorageState` and `useCounter`, passes the callback and delay of `useInterval` and `useTimeout` as one options object, moves the positional callback, comparer or delay of `useLongPress`, `useIntersectionObserver`, `usePreservedCallback`, `useInputState`, `usePrevious`, `usePreservedReference`, `useOutsideClickEffect`, `useDebouncedValue`, `useThrottledValue` and `useConditionalEffect` into their options object, renames the options that changed (`timeThreshold`, `delay`, `transitionDuration`, `onChange`, `click`, `doubleClick`) and replaces `edges` with `leading` and `trailing`. A call it cannot rewrite safely, such as options passed as a variable whose keys were renamed, is left as is and printed as a `REP` line.
