---
'react-simplikit': patch
---

Correct the `useVisualViewport` docs on `offsetTop`: it is 0 or positive, growing when iOS scrolls a focused input above the keyboard, and it is not the keyboard height.
