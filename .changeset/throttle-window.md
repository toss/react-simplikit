---
'react-simplikit': patch
---

fix(useThrottledCallback, useThrottledValue, useThrottledState, useThrottle, useScrollDirection): run the trailing call when the throttle window ends instead of restarting the wait on every call, so updates keep a steady `throttleMs` interval. A call made right after a trailing run now waits for the window to end instead of running immediately
