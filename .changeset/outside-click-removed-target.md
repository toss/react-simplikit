---
'react-simplikit': patch
---

fix(useOutsideClickEffect): treat a click as inside when the clicked element removes itself

A click on an element that its own handler removes, such as the delete button of a tag, called `onOutsideClick` even though the element was inside the container.
