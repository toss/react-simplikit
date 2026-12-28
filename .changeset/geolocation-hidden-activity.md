---
'react-simplikit': patch
---

fix(useGeolocation): set `isTracking` and `loading` to `false` when React's `<Activity>` hides the component

Hiding the component stopped the watch, but a watch started with `startTracking()` still looked active after the component was shown again.
