---
'react-simplikit': patch
---

`useCallbackOnce` now resets before layout effects and the effects of child components run. Calling the returned function from those effects no longer runs the callback twice for the same `deps`, or skips it right after `deps` change.
