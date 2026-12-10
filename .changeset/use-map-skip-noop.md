---
'react-simplikit': patch
---

`useMap` no longer creates a new Map when `set` or `remove` changes nothing, so the state keeps the same reference.
