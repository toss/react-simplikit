---
'react-simplikit': patch
---

`useList`'s `removeAt` now leaves the list unchanged when the index is not an integer or is outside the list, the same as `updateAt`. Before, an index further back than the start, such as `removeAt(-4)` on a list of three, removed the first item, and an index past the end caused a re-render without removing anything.
