---
'react-simplikit': patch
---

Keep the `body` locked until the last component using `useBodyScrollLock` unmounts: closing a nested dialog no longer unlocks the page behind a modal that is still open. `enableBodyScrollLock` and `disableBodyScrollLock` are unchanged.
