---
'react-simplikit': patch
---

fix(useMap, useSet): copy the values when `setAll` or `reset` is called, so changing the original `Map`, `Set` or array right after the call no longer changes the state
