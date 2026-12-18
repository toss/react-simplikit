---
'react-simplikit': patch
---

`useImpressionRef` and `ImpressionArea` now call `onImpressionStart` only after the element has stayed visible for `timeThresholdMs` without interruption, as documented. Previously `onImpressionStart` was called as soon as the element appeared, so an element that only passed through the viewport was reported as an impression, and its `onImpressionEnd` was called `timeThresholdMs` later.

If the element leaves, or the tab is hidden, before `timeThresholdMs` has passed, neither callback is called. `onImpressionEnd` is called as soon as an impressed element leaves. With `timeThresholdMs: 0`, the default, `onImpressionStart` is still called immediately.
