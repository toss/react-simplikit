---
'react-simplikit': patch
---

fix(useThrottledCallback, useThrottledState, useThrottledValue, useThrottle, useScrollDirection): run at most once per `throttleMs`. A call made right after a trailing run no longer runs immediately, and the trailing run now happens when the window ends instead of `throttleMs` after the last call
