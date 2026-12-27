---
'react-simplikit': patch
---

fix(useDoubleClick): call the latest onClick when the delay ends

If the component rendered again while a single click was waiting for `delayMs`, the click ran the `onClick` from the earlier render, which could read old state or props.
