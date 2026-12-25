---
'react-simplikit': patch
---

fix(useLongPress): end the press when the touch is canceled or the mouse leaves

A canceled touch left the timer running, so `onLongPress` could still be called after the touch was gone. When a long press had already started, neither a canceled touch nor the mouse leaving the element called `onLongPressEnd`. Spread the returned handlers as before to pick up the new `onTouchCancel`.
