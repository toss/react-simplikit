---
'react-simplikit': patch
---

fix(useOutsideClickEffect): treat a click as inside when it closes one of several containers

With `[trigger, menu]`, a click on a menu item that closes the menu called `onOutsideClick` even though the item was inside a container.
