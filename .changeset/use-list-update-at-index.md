---
'react-simplikit': patch
---

`useList`'s `updateAt` now counts a negative index back from the end, the same as `insertAt` and `removeAt`, so `updateAt(-1, value)` updates the last item instead of adding a `-1` property to the array. When the index is not an integer, or is still below 0 after counting from the end, the list is left unchanged and no re-render happens. An index past the end still assigns there like a plain array does, now stated in the JSDoc.
