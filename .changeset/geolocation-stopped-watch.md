---
'react-simplikit': patch
---

fix(useGeolocation): keep a stopped watch stopped when a position option changes

With `mountBehavior: 'watch'`, changing `enableHighAccuracy`, `maximumAge` or `timeout` after `stopTracking()` started tracking the location again.
