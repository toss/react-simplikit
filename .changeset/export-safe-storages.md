---
'react-simplikit': minor
---

`safeLocalStorage` and `safeSessionStorage` are now exported, so `useStorageState` can keep a value in `sessionStorage` with `{ storage: safeSessionStorage }`. The type of that option is exported as `StorageAdapter`.
