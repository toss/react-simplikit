---
'react-simplikit': patch
---

fix(useDebouncedCallback, useThrottledCallback): keep a call made inside the callback

A callback that called its own debounced or throttled function lost that call. It now stays pending like any other call. This also fixes the deprecated `useDebounce` and `useThrottle`.
