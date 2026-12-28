---
'react-simplikit': patch
---

`mergeProps` now skips a falsy `className`, so `className: isActive && 'active'` no longer adds a class named `"false"` when the condition is not met.
