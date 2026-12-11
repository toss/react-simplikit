---
'react-simplikit': patch
---

`ImpressionArea` no longer unobserves and re-observes its element on every re-render. It passed a new merged ref callback on each render, so React detached and re-attached it, and the re-observed element reported a fresh entry that could restart the `timeThresholdMs` timer of a pending impression end. The merged ref now changes only when the forwarded `ref` or the impression options change.
