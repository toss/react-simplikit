---
'react-simplikit': patch
---

fix(getKeyboardHeight): do not report a keyboard when the page is only pinch-zoomed

Zooming shrinks the visual viewport, so in Chrome `getKeyboardHeight` returned a positive height with no keyboard on screen. `isKeyboardVisible`, `subscribeKeyboardHeight`, `useKeyboardHeight` and `useAvoidKeyboard` were affected too.
