---
'react-simplikit': patch
---

`useControlledState` now stores a function passed as `defaultValue` without calling it during render. This also prevents an unused default from running when `value` is provided.

When uncontrolled, `onChange` now follows React's `Object.is` comparison after state updates. An initial `NaN` no longer triggers `onChange` on mount, and changing from `0` to `-0` triggers it once.
