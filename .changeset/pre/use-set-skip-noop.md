---
'react-simplikit': patch
---

`useSet` no longer creates a new Set when `add` or `remove` changes nothing, so the state keeps the same reference.
