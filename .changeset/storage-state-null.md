---
'react-simplikit': patch
---

fix(useStorageState): store `null` instead of removing the value

`setValue(null)` removed the stored value, so the state went back to `defaultValue`, or to `undefined` without one. `null` is now stored like any other JSON value.

Use `setValue(undefined)` to remove the value. It is no longer a type error when `defaultValue` is passed, and the state is still typed without `undefined`.
