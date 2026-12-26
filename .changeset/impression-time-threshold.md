---
'react-simplikit': patch
---

`useImpressionRef` and `ImpressionArea` now call `onImpressionStart` only after the element has stayed visible for `timeThresholdMs` without interruption, as documented. Previously `onImpressionStart` was called as soon as the element appeared, so an element that only passed through the viewport was reported as an impression, and its `onImpressionEnd` was called `timeThresholdMs` later.

If the element leaves, or the tab is hidden, before `timeThresholdMs` has passed, neither callback is called. `onImpressionEnd` is called as soon as an impressed element leaves. With `timeThresholdMs: 0`, the default, `onImpressionStart` is still called immediately.

An element whose visible ratio is exactly `areaThreshold` is now always counted as visible. Chrome reports the ratio in single precision, so values such as `0.7` or `0.9` could miss it.

When the tab becomes visible again, the element's current position is checked before `onImpressionStart` is called. Previously a change that happened while the tab was hidden could be ignored, so `onImpressionStart` could be missed or called for an element that had already left.
