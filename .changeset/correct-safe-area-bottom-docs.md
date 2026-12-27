---
'react-simplikit': patch
---

Correct the description of the `safeAreaBottom` option of `useAvoidKeyboard`. It moves the element further up while the keyboard is open, and has no effect while the keyboard is hidden.
