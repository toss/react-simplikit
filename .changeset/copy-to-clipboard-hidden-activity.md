---
'react-simplikit': patch
---

fix(useCopyToClipboard): reset `isCopied` when React's `<Activity>` hides the component

`isCopied` stayed `true` after the component was shown again, because hiding it cleared the reset timer.
