---
'react-simplikit': patch
---

`useControlledState` now types `defaultValue` as `T | (() => T)` to match its existing lazy initialization behavior. For example, `defaultValue: () => 5` infers a `number` state.

When uncontrolled, `onChange` now follows React's `Object.is` comparison after state updates. An initial `NaN` no longer triggers `onChange` on mount, and changing from `0` to `-0` triggers it once.
