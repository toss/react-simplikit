---
'react-simplikit': patch
---

fix(useCallbackOnce): run the callback once when it is called again while running

A call made while the callback was still running, for example from an event the callback itself dispatches, ran the callback a second time.
