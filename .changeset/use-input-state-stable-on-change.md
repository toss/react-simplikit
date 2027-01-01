---
'react-simplikit': patch
---

refactor(useInputState): keep the onChange reference stable across renders

`useInputState` now returns the same `onChange` function across renders, even when `value` or `transformValue` changes.
